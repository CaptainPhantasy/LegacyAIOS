import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
// import Stripe from 'stripe';

// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
//   apiVersion: '2025-08-27.basil'
// });

export async function POST(req: NextRequest) {
  // Temporarily disabled for beta testing
  return new Response('Webhook integration temporarily disabled for beta testing', { status: 503 });
  
  // const supabase = createRouteHandlerClient({ cookies });
  // const sig = req.headers.get('stripe-signature')!;
  // const body = await req.text();
  
  // let event;
  
  // try {
  //   event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  // } catch (err: any) {
  //   return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  // }
  
  // if (event.type === 'checkout.session.completed') {
  //   const session = event.data.object;
  //   const userId = session.metadata.userId;
  //   const credits = parseInt(session.metadata.credits);
    
  //   await supabase.from('credits_ledger').insert({
  //     user_id: userId,
  //     delta_credits: credits,
  //     reason: 'purchase'
  //   });
  // }
  
  // return new Response('OK');
}
