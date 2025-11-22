
'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine';
import type { Client } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Route } from 'lucide-react';
import { useI18n } from '@/context/i18n';
import ReactDOMServer from 'react-dom/server';
import type { useToast } from '@/hooks/use-toast';

interface ClientMapProps {
    clients: Client[];
    selectedClientId: string | null;
    routeToClient: Client | null;
    onRouteFinish: () => void;
    toast: ReturnType<typeof useToast>['toast'];
}

const statusColors = {
  Active: '#22c55e', // green-500
  Lead: '#f59e0b', // amber-500
  Lost: '#ef4444', // red-500
};

// Custom icon for client markers
const createCustomIcon = (client: Client, isSelected: boolean) => {
    const color = statusColors[client.status] || '#9ca3af'; // gray-400
    const size = isSelected ? 48 : 36;
    const animation = isSelected ? 'animate-pulse' : '';

    const iconHtml = ReactDOMServer.renderToString(
      <div className={`relative flex items-center justify-center rounded-full bg-background ${animation}`} style={{ width: `${size}px`, height: `${size}px`, boxShadow: `0 0 0 3px ${color}`}}>
          <Avatar className="h-full w-full">
            <AvatarImage src={client.avatar} alt={`${client.firstName} ${client.lastName}`} className="object-cover" />
            <AvatarFallback>{client.firstName?.[0]}{client.lastName?.[0]}</AvatarFallback>
          </Avatar>
      </div>
    );
    
    return L.divIcon({
        html: iconHtml,
        className: 'bg-transparent border-none',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
};

export default function ClientMap({ clients, selectedClientId, routeToClient, onRouteFinish, toast }: ClientMapProps) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstance = useRef<L.Map | null>(null);
    const markersRef = useRef<L.Marker[]>([]);
    const routeControlRef = useRef<L.Routing.Control | null>(null);
    const { t } = useI18n();

    // Initialize map
    useEffect(() => {
        if (mapRef.current && !mapInstance.current) {
            mapInstance.current = L.map(mapRef.current, {
                center: [40.7128, -74.0060], // Default to NYC
                zoom: 2,
                scrollWheelZoom: true,
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            }).addTo(mapInstance.current);
        }
        
        return () => {
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, []);

    // Update markers when clients change
    useEffect(() => {
        const map = mapInstance.current;
        if (!map) return;

        markersRef.current.forEach(marker => marker.remove());
        markersRef.current = [];

        clients.forEach(client => {
            const lat = client.address?.lat;
            const lng = client.address?.lng;
            if (lat === undefined || lng === undefined) return;

            const isSelected = client.id === selectedClientId;
            const icon = createCustomIcon(client, isSelected);
            
            const popupContent = ReactDOMServer.renderToString(
                <div className="flex flex-col gap-1 text-sm w-48">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-10 w-10 border">
                            <AvatarImage src={client.avatar} alt="Avatar" />
                            <AvatarFallback>{client.firstName?.[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-bold">{`${client.firstName} ${client.lastName}`}</p>
                            <p className="text-xs">{client.company}</p>
                        </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{`${client.address?.city || ''}, ${client.address?.country || ''}`}</p>
                    <Badge variant={ client.status === 'Active' ? 'default' : client.status === 'Lead' ? 'secondary' : 'destructive'} className="self-start mt-1 font-normal">
                        {t(`clients.status.${client.status.toLowerCase()}` as any)}
                    </Badge>
                </div>
            );

            const marker = L.marker([lat, lng], { icon }).addTo(map).bindPopup(popupContent);
            markersRef.current.push(marker);
        });

    }, [clients, selectedClientId, t]);

    // Fly to selected client
    useEffect(() => {
        const map = mapInstance.current;
        const selectedClient = clients.find(c => c.id === selectedClientId);

        if (map && selectedClient && selectedClient.address?.lat && selectedClient.address?.lng) {
            map.flyTo([selectedClient.address.lat, selectedClient.address.lng], 13);
        }
    }, [selectedClientId, clients]);

    // Handle routing
    useEffect(() => {
        const map = mapInstance.current;
        if (!map) return;

        // Clear previous route if it exists
        if (routeControlRef.current) {
            map.removeControl(routeControlRef.current);
            routeControlRef.current = null;
        }

        if (routeToClient && routeToClient.address?.lat && routeToClient.address?.lng) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const start = L.latLng(position.coords.latitude, position.coords.longitude);
                    const end = L.latLng(routeToClient.address!.lat!, routeToClient.address!.lng!);

                    const control = L.Routing.control({
                        waypoints: [start, end],
                        routeWhileDragging: true,
                        show: false, // We hide the default instructions panel
                        addWaypoints: false,
                        lineOptions: {
                           styles: [{ color: 'hsl(var(--primary))', opacity: 0.8, weight: 6 }]
                        },
                        createMarker: function() { return null; } // Disable default markers
                    }).addTo(map);

                    routeControlRef.current = control;
                    onRouteFinish();
                },
                (error) => {
                    console.error("Geolocation error:", error.message);
                    toast({
                        variant: 'destructive',
                        title: t('map.errors.locationError'),
                        description: t('map.errors.locationErrorDescription', { error: error.message }),
                    });
                    onRouteFinish();
                }
            );
        }
    }, [routeToClient, onRouteFinish, toast, t]);


    return <div id="map" ref={mapRef} style={{ height: '100%', width: '100%', zIndex: 0 }} />;
}
