import {Event} from "./simulation";
const API_URL = "http://localhost:8083/api/v1/locations";

export function createPayload(event: Event) {

    return {
    orderId:"1045",
    riderId:"07",
    eventType:event.type,
    lat:event.lat,
    lng:event.lng,
    timestamp:new Date().toISOString()
   }
}

export async function publishLocation(event: Event) {

    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json", 
        },
        body: JSON.stringify(createPayload(event)),
        signal: AbortSignal.timeout(10000),
    })
    if(!response.ok){
       throw new Error(`Failed to publish location: ${response.status} ${response.statusText}`);
    }
    return response.json();
}