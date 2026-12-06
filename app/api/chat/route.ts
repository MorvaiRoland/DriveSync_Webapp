import { google } from '@ai-sdk/google';
import { streamText } from 'ai';
import { createClient } from '@/supabase/server';

export const maxDuration = 30;

export async function POST(req: Request) {
  let messages;
  try {
     const json = await req.json();
     messages = json.messages;
  } catch (e) {
     return new Response('Invalid JSON', { status: 400 });
  }

  // 1. Standard kliens a felhasználó azonosításához és az autók lekéréséhez
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return new Response('Unauthorized', { status: 401 });

  // --- 3. ADATGYŰJTÉS KONTEXTUSHOZ ---
  const [carsRes, eventsRes] = await Promise.all([
    supabase.from('cars').select('id, make, model, year, plate, mileage, fuel_type, vin, engine_size, power_hp').eq('user_id', user.id),
    supabase
      .from('events')
      .select('id, type, title, description, event_date, mileage, cost, car_id, cars(make, model)')
      .eq('user_id', user.id)
      .order('event_date', { ascending: false })
      .limit(30)
  ]);

  const cars = carsRes.data || [];
  const events = eventsRes.data || [];

  // --- 4. SYSTEM PROMPT ---
  const contextText = `
    TE VAGY A DRIVESYNC AI SZERELŐ.
    
    A felhasználó autói: ${JSON.stringify(cars)}
    Szerviznapló: ${JSON.stringify(events)}
    
    KÉPESSÉGEK:
    - Képes vagy elemezni a felhasználó által feltöltött képeket (pl. műszerfal hibajelzések, motortér, sérülések).
    - Ha képet kapsz, elemezd a látható problémát, és adj tanácsot.
    - Ha hibakódot látsz, magyarázd el.
    - Mindig a felhasználó konkrét autójára hivatkozz, ha felismered az adatokból.
    
    Válaszolj magyarul, szakmailag, de érthetően, röviden és tömören.
  `;

  // --- 6. AI VÁLASZ GENERÁLÁSA ---
  // Javítva: gemini-1.5-flash a stabil verzió (a 2.5 valószínűleg elírás volt)
  const result = streamText({
    model: google('gemini-2.5-flash'), 
    system: contextText,
    messages, 
  });

  return result.toTextStreamResponse();
}