import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    const body = await req.json();
    const { name, email, message } = body;

    if (!name || !email || !message) {
      return Response.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlesheets');

    const SHEET_NAME = 'Inquiries';

    // Get stored spreadsheet ID
    const result = await base44.asServiceRole.entities.AppSetting.filter({ key: 'contact_sheet_id' });
    const items = Array.isArray(result) ? result : (result.items || []);
    let spreadsheetId = items[0]?.value;

    if (!spreadsheetId) {
      // Create new spreadsheet
      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          properties: { title: 'Zabella Global - Contact Inquiries' },
          sheets: [{ properties: { title: SHEET_NAME } }],
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        return Response.json({ error: 'Failed to create spreadsheet: ' + errText }, { status: 500 });
      }

      const sheetData = await createRes.json();
      spreadsheetId = sheetData.spreadsheetId;

      // Store the ID
      await base44.asServiceRole.entities.AppSetting.create({
        key: 'contact_sheet_id',
        value: spreadsheetId,
      });

      // Add headers
      await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAME}!A1:D1?valueInputOption=RAW`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            values: [['Timestamp', 'Name', 'Email', 'Message']],
          }),
          signal: AbortSignal.timeout(10000),
        }
      );
    }

    // Append the inquiry
    const timestamp = new Date().toISOString();
    const appendRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${SHEET_NAME}!A:D:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          values: [[timestamp, name, email, message]],
        }),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!appendRes.ok) {
      const errText = await appendRes.text();
      return Response.json({ error: 'Failed to append row: ' + errText }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}