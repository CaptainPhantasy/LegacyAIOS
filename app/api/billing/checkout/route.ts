import { NextRequest } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
// import Stripe from 'stripe';

// const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { 
//   apiVersion: '2025-08-27.basil' 
// });

export async function POST(req: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }
  
  const { priceId, credits } = await req.json();
  
  // Temporarily disabled for beta testing
  return new Response('Billing integration temporarily disabled for beta testing', { status: 503 });
  
  // const checkoutSession = await stripe.checkout.sessions.create({
  //   mode: 'payment',
  //   customer_email: session.user.email,
  //   line_items: [{
  //     price: priceId,
  //     quantity: 1
  //   }],
  //   metadata: {
  //     userId: session.user.id,
  //     credits: credits.toString()
  //   },
  //   success_url: `${process.env.APP_URL}/dashboard?purchase=success`,
  //   cancel_url: `${process.env.APP_URL}/billing`
  // });
  
  // return Response.json({ url: checkoutSession.url });
}
