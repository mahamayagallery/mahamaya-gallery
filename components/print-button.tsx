"use client";
import { Printer } from "lucide-react";
export function PrintButton(){return <button className="button button-gold no-print" onClick={()=>window.print()}><Printer size={15}/> Print / save PDF</button>;}
