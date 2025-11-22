
'use server';
/**
 * @fileoverview This file contains the service for interacting with Google Sheets and Google Drive.
 * It handles creating, reading, updating, and deleting client data, and uploading client photos.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { google } from 'googleapis';
import { ClientSchema, type Client } from '@/lib/types';
import { GaxiosError } from 'gaxios';
import { Readable } from 'stream';

const SPREADSHEET_NAME = 'SmartClientMap - Client Data';
const DRIVE_FOLDER_NAME = 'SmartClientMap Client Photos';
const SHEET_NAME = 'Clients';

// Define a common input schema for flows that need an access token
const AuthInputSchema = z.object({
    accessToken: z.string().optional(),
});
type AuthInput = z.infer<typeof AuthInputSchema>;


// Helper function to get an authenticated Sheets API client
async function getSheetsClient(accessToken?: string) {
  if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required. Access token is missing.");
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.sheets({ version: 'v4', auth: oauth2Client });
}

// Helper function to get an authenticated Drive API client
async function getDriveClient(accessToken?: string) {
    if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required. Access token is missing.");
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });
    return google.drive({ version: 'v3', auth: oauth2Client });
}

const findOrCreateSheetFlow = ai.defineFlow(
  {
    name: 'findOrCreateSheetFlow',
    inputSchema: AuthInputSchema,
    outputSchema: z.string(), // Returns the spreadsheetId
  },
  async ({ accessToken }) => {
    if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to find or create the sheet.");
    const drive = await getDriveClient(accessToken);
    
    // 1. Search for the spreadsheet by name
    const searchResponse = await drive.files.list({
      q: `name='${SPREADSHEET_NAME}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed = false`,
      spaces: 'drive',
      fields: 'files(id, name)',
    });

    if (searchResponse.data.files && searchResponse.data.files.length > 0) {
      return searchResponse.data.files[0].id!;
    }

    // 2. If not found, create it
    const sheets = await getSheetsClient(accessToken);
    const createResponse = await sheets.spreadsheets.create({
        requestBody: {
            properties: { title: SPREADSHEET_NAME },
            sheets: [{
                properties: {
                    title: SHEET_NAME,
                }
            }]
        }
    });
    
    const spreadsheetId = createResponse.data.spreadsheetId!;

    // 3. Set header row
    const headers = [Object.keys(ClientSchema.shape)];
    await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_NAME}!A1`,
        valueInputOption: 'RAW',
        requestBody: {
            values: headers
        }
    });

    return spreadsheetId;
  }
);

/**
 * Finds the spreadsheet ID for our client data, creating it if it doesn't exist.
 */
export async function findOrCreateSheet(input: AuthInput): Promise<string> {
    return findOrCreateSheetFlow(input);
}


/**
 * Public function to get all clients from the Google Sheet.
 */
export const getClients = ai.defineFlow(
  {
    name: 'getClients',
    inputSchema: AuthInputSchema.optional(),
    outputSchema: z.array(ClientSchema),
  },
  async (input) => {
    const accessToken = input?.accessToken;
    if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to get clients.");
    const spreadsheetId = await findOrCreateSheetFlow({ accessToken });
    const sheets = await getSheetsClient(accessToken);

    const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: SHEET_NAME,
    });
    
    const rows = response.data.values;
    if (!rows || rows.length <= 1) {
        return []; // No data or only header
    }

    const headers = rows[0];
    const clients = rows.slice(1).map(row => {
        const client: Record<string, any> = {};
        headers.forEach((header, index) => {
            if (header === 'address') {
                try {
                    client[header] = JSON.parse(row[index] || '{}');
                } catch {
                    client[header] = {};
                }
            } else {
                client[header] = row[index];
            }
        });
        if (!client.id) client.id = `client-gen-${Math.random()}`; // Fallback ID
        if (!client.status) client.status = 'Lead';
        
        // Ensure lat/lng are numbers
        if (client.address?.lat) client.address.lat = parseFloat(client.address.lat);
        if (client.address?.lng) client.address.lng = parseFloat(client.address.lng);
        
        return ClientSchema.parse(client);
    }).filter(Boolean); // Filter out any parsing errors

    return clients;
  }
);


const SaveClientInputSchema = z.object({
    clientData: ClientSchema.omit({ id: true, createdAt: true, updatedAt: true }),
    accessToken: z.string().optional(),
});

/**
 * Public function to save (add or update) a client in the Google Sheet.
 */
export const saveClient = ai.defineFlow(
  {
    name: 'saveClient',
    inputSchema: SaveClientInputSchema,
    outputSchema: ClientSchema,
  },
  async ({ clientData, accessToken }) => {
    if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to save a client.");
    const spreadsheetId = await findOrCreateSheetFlow({ accessToken });
    const sheets = await getSheetsClient(accessToken);

    const newId = `client-${Date.now()}`;
    const now = new Date().toISOString();
    const newClient: Client = {
        ...(clientData as any),
        id: newId,
        createdAt: now,
        updatedAt: now,
    }

    const headers = Object.keys(ClientSchema.shape);
    const row = headers.map(header => {
        const value = (newClient as any)[header];
        if (typeof value === 'object') {
            return JSON.stringify(value);
        }
        return value;
    });

    await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: SHEET_NAME,
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
            values: [row]
        }
    });

    return newClient;
  }
);

const UpdateClientInputSchema = z.object({
    clientData: ClientSchema,
    accessToken: z.string().optional(),
});
/**
 * Public function to update an existing client in the Google Sheet.
 */
export const updateClient = ai.defineFlow(
  {
    name: 'updateClient',
    inputSchema: UpdateClientInputSchema,
    outputSchema: ClientSchema,
  },
  async ({ clientData, accessToken }) => {
    if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to update a client.");
    const spreadsheetId = await findOrCreateSheetFlow({ accessToken });
    const sheets = await getSheetsClient(accessToken);

    // 1. Fetch all data to find the row index
    const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: SHEET_NAME,
    });
    
    const rows = response.data.values;
    if (!rows || rows.length <= 1) {
        throw new Error("Client not found or sheet is empty.");
    }

    const headers = rows[0];
    const idColumnIndex = headers.findIndex(h => h === 'id');
    if (idColumnIndex === -1) throw new Error("Sheet is missing 'id' column.");

    const rowIndex = rows.findIndex(row => row[idColumnIndex] === clientData.id);
    if (rowIndex === -1) throw new Error(`Client with ID ${clientData.id} not found.`);

    // 2. Prepare the updated row
    const updatedClient = {
        ...clientData,
        updatedAt: new Date().toISOString()
    };
    const rowData = headers.map(header => {
      const value = (updatedClient as any)[header];
      if (typeof value === 'object') return JSON.stringify(value);
      return value;
    });

    // 3. Update the specific row
    const range = `${SHEET_NAME}!A${rowIndex + 1}`; // +1 because sheet rows are 1-indexed
    await sheets.spreadsheets.values.update({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: {
            values: [rowData]
        }
    });

    return updatedClient;
  }
);


const DeleteClientInputSchema = z.object({
    id: z.string(),
    accessToken: z.string().optional(),
});
/**
 * Public function to delete a client from the Google Sheet.
 */
export const deleteClient = ai.defineFlow(
  {
    name: 'deleteClient',
    inputSchema: DeleteClientInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async ({ id, accessToken }) => {
     if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to delete a client.");
     const spreadsheetId = await findOrCreateSheetFlow({ accessToken });
     const sheets = await getSheetsClient(accessToken);

     const response = await sheets.spreadsheets.values.get({
         spreadsheetId,
         range: SHEET_NAME,
     });

     const rows = response.data.values;
     if (!rows) {
        return { success: false };
     }
     
     const idColumnIndex = rows[0].findIndex(header => header.toLowerCase() === 'id');
     if (idColumnIndex === -1) {
         console.error("'id' column not found in the sheet.");
         return { success: false };
     }
     
     const rowIndexToDelete = rows.findIndex(row => row[idColumnIndex] === id);

     if (rowIndexToDelete === -1) {
         return { success: false }; // Client not found
     }

     const sheetInfo = await sheets.spreadsheets.get({ spreadsheetId });
     const sheetId = sheetInfo.data.sheets?.find(s => s.properties?.title === SHEET_NAME)?.properties?.sheetId;
     if (sheetId === undefined || sheetId === null) {
        console.error(`Sheet "${SHEET_NAME}" not found.`);
        return { success: false };
     }


     await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
            requests: [{
                deleteDimension: {
                    range: {
                        sheetId: sheetId,
                        dimension: 'ROWS',
                        startIndex: rowIndexToDelete,
                        endIndex: rowIndexToDelete + 1
                    }
                }
            }]
        }
     });
    
    return { success: true };
  }
);

// Helper function to find or create the dedicated folder in Google Drive
async function findOrCreateDriveFolder(drive: any, folderName: string): Promise<string> {
    const q = `mimeType='application/vnd.google-apps.folder' and name='${folderName}' and trashed=false`;
    try {
        const res = await drive.files.list({ q, fields: 'files(id, name)', spaces: 'drive' });
        if (res.data.files && res.data.files.length > 0) {
            return res.data.files[0].id!;
        } else {
            const fileMetadata = {
                name: folderName,
                mimeType: 'application/vnd.google-apps.folder'
            };
            const folder = await drive.files.create({
                resource: fileMetadata,
                fields: 'id'
            });
            return folder.data.id!;
        }
    } catch (err: unknown) {
        // This is a temporary workaround to handle a known issue in the Google Drive API
        // where it sometimes returns a 404 for a valid query.
         if (err instanceof GaxiosError && err.response?.status === 404) {
            console.warn('Received a 404 for a folder search, retrying by creating.');
             const fileMetadata = {
                name: folderName,
                mimeType: 'application/vnd.google-apps.folder'
            };
            const folder = await drive.files.create({
                resource: fileMetadata,
                fields: 'id'
            });
            return folder.data.id!;
        }
        // Re-throw other errors
        throw err;
    }
}


const UploadFileInputSchema = z.object({
    fileDataUri: z.string().describe("The file content as a data URI."),
    accessToken: z.string().optional(),
});

/**
 * Uploads a file to a dedicated folder in the user's Google Drive.
 */
export const uploadFileToDrive = ai.defineFlow(
    {
        name: 'uploadFileToDrive',
        inputSchema: UploadFileInputSchema,
        outputSchema: z.object({ webViewLink: z.string() }),
    },
    async ({ fileDataUri, accessToken }) => {
        if (!accessToken) throw new Error("UNAUTHENTICATED: Authentication is required to upload files.");
        const drive = await getDriveClient(accessToken);
        const folderId = await findOrCreateDriveFolder(drive, DRIVE_FOLDER_NAME);

        const [metadataPart, dataPart] = fileDataUri.split(',');
        const mimeType = metadataPart.match(/:(.*?);/)?.[1];
        if (!mimeType) throw new Error("Invalid data URI: MIME type not found.");

        const fileMetadata = {
            name: `client-photo-${Date.now()}`,
            parents: [folderId]
        };

        const imageBuffer = Buffer.from(dataPart, 'base64');

        const media = {
            mimeType: mimeType,
            body: Readable.from(imageBuffer)
        };
        
        const file = await drive.files.create({
            resource: fileMetadata,
            media: media,
            fields: 'id, webViewLink'
        });
        
        const fileId = file.data.id!;
        
        // Make the file publicly readable
        await drive.permissions.create({
            fileId: fileId,
            requestBody: {
                role: 'reader',
                type: 'anyone'
            }
        });

        // The webViewLink is not a direct image URL. We need to construct one.
        const directImageUrl = `https://lh3.googleusercontent.com/d/${fileId}`;

        return { webViewLink: directImageUrl };
    }
);

    
