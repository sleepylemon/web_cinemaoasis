import {mkdir,writeFile,rm} from 'node:fs/promises';
import {connect,FOLDER,DOC,SHEET,unique} from './google-drive.mjs';
const drive=await connect();
const root=await drive.children(drive.root.id);
const lib=unique(root,'01 - Film Library',FOLDER);
const branding=unique(root,'04 - Branding',FOLDER,false);
const brandAssets=new URL('../public/images/branding/',import.meta.url);
await rm(brandAssets,{recursive:true,force:true});
let logo='';
if(branding){
 const file=unique(await drive.children(branding.id),'logo.png',undefined,false);
 if(file){
  if(file.mimeType!=='image/png'||Number(file.size)>15*1024*1024)throw Error('Branding logo.png must be a PNG up to 15 MB');
  const bytes=await drive.download(file.id);
  if(bytes.length>15*1024*1024||bytes.length<8||bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid or oversized branding PNG');
  await mkdir(brandAssets,{recursive:true});
  await writeFile(new URL('logo.png',brandAssets),bytes);
  logo='images/branding/logo.png';
  console.log('[OK] Branding logo.png synced');
 }else console.log('[OPTIONAL] Branding logo.png missing; using text wordmark');
}
const movies=[],ids=new Set();
const assets=new URL('../public/images/films/',import.meta.url);
await rm(assets,{recursive:true,force:true});
function parse(text){
 const fields={};let key;
 for(const line of text.replace(/^\uFEFF/,'').split(/\r?\n/)){
 const match=line.match(/^\s*(Film ID|Title \(EN\)|Title \(TH\)|Director|Release Year|Duration|Country|Genre|Language|Subtitles|Trailer URL|Synopsis \(TH\)|Synopsis \(EN\)|Publish)\s*:\s*(.*)$/i);
 if(match){key=match[1].toLowerCase();if(Object.hasOwn(fields,key))throw Error('Duplicate document field: '+key);fields[key]=match[2];}
 else if(key&&line.trim())fields[key]+='\n'+line;
 }
 return fields;
}
for(const folder of (await drive.children(lib.id)).filter(f=>f.mimeType===FOLDER)){
 const files=await drive.children(folder.id);
 const doc=unique(files,'Film Information',DOC,false);
 if(!doc){console.log('[SKIP] '+JSON.stringify(folder.name)+': missing Film Information Google Doc');continue;}
 const f=parse(await drive.exportText(doc.id));
 if(f.publish?.trim().toLowerCase()!=='yes'){console.log('[SKIP] '+JSON.stringify(folder.name)+': Publish is not Yes');continue;}
 const id=f['film id']?.trim(),duration=Number(f.duration);
 if(!id||!/^[a-z0-9-]+$/.test(id)||ids.has(id))throw Error('Missing, invalid or duplicate Film ID');
 if(!f['title (en)']?.trim()||!f['title (th)']?.trim()||!f['synopsis (en)']?.trim()||!f['synopsis (th)']?.trim()||!Number.isInteger(duration)||duration<=0)throw Error('Missing required fields for '+id);
 const trailer=f['trailer url']?.trim()||'';
 if(trailer&&!/^https:\/\//i.test(trailer))throw Error('Trailer must use HTTPS');
 ids.add(id);
 const movie={id,title:{en:f['title (en)'].trim(),th:f['title (th)'].trim()},synopsis:{en:f['synopsis (en)'].trim(),th:f['synopsis (th)'].trim()},director:f.director?.trim()||'',duration,year:f['release year']||'',country:f.country||'',genre:f.genre||'',language:f.language||'',subtitles:f.subtitles||'',poster:'',cover:'',gallery:[],trailer,showtimes:[]};
 const dest=new URL(id+'/',assets);
 async function save(file,name){
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.mimeType];
  if(!ext||Number(file.size)>15*1024*1024)throw Error('Unsupported or oversized image for '+id);
  const bytes=await drive.download(file.id);
  if(bytes.length>15*1024*1024)throw Error('Image exceeds 15MB');
  const filename=name+'.'+ext;
  await mkdir(dest,{recursive:true});await writeFile(new URL(filename,dest),bytes);
  return '/web_cinemaoasis/images/films/'+id+'/'+filename;
 }
 for(const name of ['poster','cover']){
  const matches=files.filter(x=>new RegExp('^'+name+'\\.(jpg|jpeg|png|webp)$','i').test(x.name));
  if(matches.length>1)throw Error('Duplicate '+name+' for '+id);
  if(matches[0])movie[name]=await save(matches[0],name);
 }
 const gallery=unique(files,'Gallery',FOLDER,false);
 if(gallery){let n=0;for(const image of (await drive.children(gallery.id)).filter(x=>['image/jpeg','image/png','image/webp'].includes(x.mimeType)).sort((a,b)=>a.name.localeCompare(b.name)))movie.gallery.push(await save(image,'gallery-'+(++n)));}
 movies.push(movie);
 console.log('[OK] Imported film '+id);
}
function csv(text){
 const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if(c==='\n'&&!quoted){row.push(field.replace(/\r$/,''));rows.push(row);row=[];field='';}else field+=c;}
 if(quoted)throw Error('Unclosed CSV quote');if(field||row.length){row.push(field.replace(/\r$/,''));rows.push(row);}return rows;
}
const program=unique(root,'02 - Screening Programs',FOLDER,false);
if(program){
 const sheet=unique(await drive.children(program.id),'Screening Schedule',SHEET,false);
 if(sheet){
 const [head,...rows]=csv((await drive.exportText(sheet.id,'text/csv')).replace(/^\uFEFF/,''));
 const cols=head?.map(x=>x.trim().toLowerCase())||[];
 if(!['film_id','date','time','status'].every(x=>cols.includes(x)))throw Error('Screening Schedule must have film_id,date,time,status headers');
 for(const row of rows){
 if(row.every(x=>!x.trim()))continue;
 const val=k=>(row[cols.indexOf(k)]||'').trim();
 if(val('status').toLowerCase()!=='scheduled')continue;
 const movie=movies.find(m=>m.id===val('film_id'));
 if(!movie)throw Error('Scheduled film missing or not published: '+val('film_id'));
 const date=val('date'),time=val('time');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid screening date/time');
 if(movie.showtimes.some(s=>s.date===date&&s.time===time))throw Error('Duplicate screening');
 movie.showtimes.push({date,time});
 }
 }
}
movies.sort((a,b)=>a.title.en.localeCompare(b.title.en));
await writeFile(new URL('../src/data/cinema.json',import.meta.url),JSON.stringify({demo:false,movies,branding:{logo}},null,2));
console.log('[OK] Synced '+movies.length+' published films; '+movies.reduce((n,m)=>n+m.showtimes.length,0)+' screenings');
