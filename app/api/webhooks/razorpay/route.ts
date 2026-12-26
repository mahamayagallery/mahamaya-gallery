import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
export const runtime="nodejs";
export async function POST(request:Request){
 const secret=process.env.RAZORPAY_WEBHOOK_SECRET;if(!secret)return NextResponse.json({error:"Webhook not configured."},{status:503});
 const raw=await request.text();const signature=request.headers.get("x-razorpay-signature")||"";const expected=createHmac("sha256",secret).update(raw).digest("hex");
 const a=Buffer.from(expected);const b=Buffer.from(signature);if(a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Invalid signature."},{status:401});
 try{
  const body=JSON.parse(raw) as {event?:string;payload?:{payment_link?:{entity?:{reference_id?:string;amount_paid?:number;status?:string}}}};
  if(body.event==="payment_link.paid"){
   const entity=body.payload?.payment_link?.entity;const ref=entity?.reference_id;
   if(ref){const admin=createAdminClient();const {data:invoice,error:readError}=await admin.from("invoices").select("id,total").eq("invoice_no",ref).maybeSingle();if(readError)throw readError;if(invoice && Number(entity?.amount_paid||0)>=Math.round(Number(invoice.total)*100)){const {error}=await admin.from("invoices").update({status:"paid",paid_at:new Date().toISOString()}).eq("id",invoice.id);if(error)throw error;}}
  }
  return NextResponse.json({received:true});
 }catch{return NextResponse.json({error:"Webhook processing failed."},{status:400});}
}
