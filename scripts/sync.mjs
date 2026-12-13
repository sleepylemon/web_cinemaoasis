import {writeFile} from 'node:fs/promises';
const id=process.env.GOOGLE_DOC_ID;
if (!id) {console.log('No GOOGLE_DOC_ID; using demo content');process.exit(0);}
if (!/^[\w-]+$/.test(id)) throw Error('Invalid Google document ID');
const response=await fetch('https://docs.google.com/document/d/'+id+'/export?format=txt',{signal:AbortSignal.timeout(30000)});
if (!response.ok) throw Error('Google Docs export failed: '+response.status);
const data=JSON.parse((await response.text()).replace(/^\uFEFF/,''));
const bilingual=x=>x&&typeof x.en==='string'&&typeof x.th==='string';
const url=x=>typeof x==='string'&&(!x||/^https:\/\//.test(x));
if(!Array.isArray(data.movies)||new Set(data.movies.map(m=>m.id)).size!==data.movies.length||data.movies.some(m=>!m||!(/^[a-z0-9-]+$/.test(m.id))||!bilingual(m.title)||!bilingual(m.synopsis)||typeof m.director!=='string'||!Number.isFinite(m.duration)||!url(m.poster)||!url(m.trailer)||!Array.isArray(m.showtimes)||m.showtimes.some(s=>!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))))throw Error('Invalid CMS schema');
await writeFile(new URL('../src/data/cinema.json',import.meta.url),JSON.stringify({...data,demo:false},null,2));
