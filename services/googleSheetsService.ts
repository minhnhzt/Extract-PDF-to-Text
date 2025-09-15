
import { ExtractedData } from '../types';

// IMPORTANT: These environment variables must be set for the Google Sheets export to work.
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const SCOPES = 'https://www.googleapis.com/auth/spreadsheets';

declare const gapi: any;
declare const google: any;

let tokenClient: any;

export function initGapiClient(callback: () => void) {
  if (!GOOGLE_API_KEY) {
    console.error("GOOGLE_API_KEY is not set. Google Sheets API will not work.");
    return;
  }
  gapi.load('client', async () => {
    await gapi.client.init({
      apiKey: GOOGLE_API_KEY,
      discoveryDocs: ['https://sheets.googleapis.com/$discovery/rest?version=v4'],
    });
    callback();
  });
}

export function initGisClient(callback: () => void) {
  if (!GOOGLE_CLIENT_ID) {
    console.error("GOOGLE_CLIENT_ID is not set. Google Sign-In will not work.");
    return;
  }
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: SCOPES,
    callback: '', // This will be dynamically set when calling requestAccessToken
  });
  callback();
}


export const handleSignIn = (callback: (tokenResponse: any) => void) => {
    if (!tokenClient) throw new Error('Google token client not initialized.');
    
    tokenClient.callback = (resp: any) => {
        if (resp.error !== undefined) {
          throw(resp);
        }
        callback(resp);
    };
    
    if (gapi.client.getToken() === null) {
        tokenClient.requestAccessToken({ prompt: 'consent' });
    } else {
        tokenClient.requestAccessToken({ prompt: '' });
    }
};

export const handleSignOut = (callback: () => void) => {
    const token = gapi.client.getToken();
    if (token !== null) {
        google.accounts.oauth2.revoke(token.access_token, () => {
            gapi.client.setToken(null);
            callback();
        });
    }
};

export const createSpreadsheetWithData = async (data: ExtractedData[]): Promise<string> => {
    if (!gapi.client.sheets) {
        throw new Error('Google Sheets API client not loaded.');
    }
    
    const headerRow = ['File Name', 'Document Type', 'Field Key', 'Field Value'];
    const dataRows = data.flatMap(doc => 
        doc.fields.map(field => [doc.fileName, doc.documentType, field.key, field.value || ''])
    );

    const rows = [headerRow, ...dataRows];

    const spreadsheetBody = {
        properties: {
            title: `Customs Document Extraction - ${new Date().toLocaleString()}`,
        },
        sheets: [{
            properties: { title: 'Extracted Data' }
        }]
    };
    
    try {
        const createResponse = await gapi.client.sheets.spreadsheets.create({
            resource: spreadsheetBody
        });

        const spreadsheetId = createResponse.result.spreadsheetId;
        const spreadsheetUrl = createResponse.result.spreadsheetUrl;
        
        if (!spreadsheetId) {
            throw new Error('Could not get spreadsheet ID from response.');
        }

        await gapi.client.sheets.spreadsheets.values.update({
            spreadsheetId: spreadsheetId,
            range: 'Extracted Data!A1',
            valueInputOption: 'USER_ENTERED',
            resource: { values: rows }
        });

        if (!spreadsheetUrl) {
            throw new Error('Could not get spreadsheet URL from response.');
        }
        return spreadsheetUrl;
    } catch (err: any) {
        console.error('Error creating spreadsheet:', err);
        throw new Error(err.result?.error?.message || 'Failed to create Google Sheet.');
    }
};