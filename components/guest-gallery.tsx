"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Heart, Image as ImageIcon } from "lucide-react";
type GuestPhoto={id:string;name:string;kind:string;url:string;downloadUrl:string};
export function GuestGallery({slug,photos,page,total}:{slug:string;photos:GuestPhoto[];page:number;total:number}) {
 const [favourites,setFavourites]=useState<string[]>([]);
 useEffect(()=>{try{setFavourites(JSON.parse(localStorage.getItem(`mg-favs-${slug}`)||"[]") as string[]);}catch{setFavourites([]);}},[slug]);
 function toggle(id:string){const next=favourites.includes(id)?favourites.filter(x=>x!==id):[...favourites,id];setFavourites(next);localStorage.setItem(`mg-favs-${slug}`,JSON.stringify(next));}
 if(!photos.length)return <section className="guest-empty"><ImageIcon size={28}/><h2>Your photographs are on their way.</h2><p>The event host has not uploaded any media yet.</p></section>;
 return <section className="guest-gallery"><div className="guest-gallery-head"><div><p className="eyebrow">THE COLLECTION</p><h2>{photos.length} memories</h2></div><span>{favourites.length} favourites on this device</span></div><div className="guest-photo-grid">{photos.map(photo=><article className="guest-photo" key={photo.id}>{photo.kind==="video"?<video src={photo.url} controls preload="metadata"/>:photo.kind==="document"?<a className="guest-document" href={photo.url} target="_blank" rel="noreferrer"><ImageIcon size={28}/><span>{photo.name}</span></a>:<a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={photo.name} loading="lazy"/></a>}<div className="guest-photo-actions"><button aria-label="Toggle favourite" className={favourites.includes(photo.id)?"favourite active":"favourite"} onClick={()=>toggle(photo.id)}><Heart size={16} fill={favourites.includes(photo.id)?"currentColor":"none"}/></button>{photo.downloadUrl&&<a href={photo.downloadUrl} className="download-link"><Download size={16}/><span>Download</span></a>}</div></article>)}</div><div className="gallery-pagination">{page>1?<Link className="button button-quiet" href={`/g/${slug}?page=${page-1}`}>Previous</Link>:<span/>}<span>Page {page} of {Math.max(1,Math.ceil(total/60))} · {total} total files</span>{page*60<total?<Link className="button button-quiet" href={`/g/${slug}?page=${page+1}`}>Next</Link>:<span/>}</div></section>;
}
