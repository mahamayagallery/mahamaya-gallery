import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { createGuestToken, guestCookieName } from "@/lib/guest-token";
const bodySchema=z.object({slug:z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),passcode:z.string().min(4).max(32)});
export async function POST(request:Request){
 try{
  const body=bodySchema.parse(await request.json());const admin=createAdminClient();
  const {data:event,error}=await admin.from("events").select("id,guest_passcode_hash,status").eq("slug",body.slug).eq("status","published").maybeSingle();
  if(error||!event?.guest_passcode_hash)return NextResponse.json({error:"Gallery not found or not published."},{status:404});
  const valid=await bcrypt.compare(body.passcode,event.guest_passcode_hash);
  if(!valid)return NextResponse.json({error:"That passcode is not correct."},{status:401});
  const response=NextResponse.json({ok:true});response.cookies.set(guestCookieName(body.slug),createGuestToken(body.slug),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:7*24*60*60});return response;
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Invalid request."},{status:400});}
}
