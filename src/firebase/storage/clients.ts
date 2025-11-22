
'use client';
import { getStorage, ref, uploadBytes, getDownloadURL, FirebaseStorage } from "firebase/storage";
import { initializeFirebase } from "..";

// This function will be updated to accept the storage instance
export const uploadClientPhoto = async (storage: FirebaseStorage, file: File, userId: string): Promise<string> => {
    if (!file) {
        throw new Error("No file provided for upload.");
    }

    const fileExtension = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExtension}`;
    const storageRef = ref(storage, `client-photos/${fileName}`);

    try {
        const snapshot = await uploadBytes(storageRef, file);
        const downloadURL = await getDownloadURL(snapshot.ref);
        return downloadURL;
    } catch (error) {
        console.error("Error uploading file:", error);
        throw new Error("Failed to upload client photo.");
    }
};


    
