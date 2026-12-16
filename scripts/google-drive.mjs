import {createSign} from 'node:crypto';
const scope='https://www.googleapis.com/auth/drive.readonly';
export const FOLDER='application/vnd.google-apps.folder';
export const DOC='application/vnd.google-apps.document';
export const SHEET='application/vnd.google-apps.spreadsheet';
export async function connect(){
 const root=process.env.CINEMA_ROOT_FOLDER_ID;
 if(!root||!process.env.GOOGLE_CREDENTIALS) throw Error('Set GOOGLE_CREDENTIALS secret and CINEMA_ROOT_FOLDER_ID variable');
 let c;try{c=JSON.parse(process.env.GOOGLE_CREDENTIALS)}catch{throw Error('Invalid credentials JSON')}
 if(c.type!=='service_account'||!c.client_email||!c.private_key) throw Error('Expected service account JSON');
 const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 const now=Math.floor(Date.now()/1000);
 const jwt=b({alg:'RS256',typ:'JWT'})+'.'+b({iss:c.client_email,scope,aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const signature=createSign('RSA-SHA256').update(jwt).sign(c.private_key,'base64url');
 const token=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:jwt+'.'+signature}),signal:AbortSignal.timeout(30000)});
 if(!token.ok)throw Error('Google authentication failed: HTTP '+token.status);
 const {access_token}=await token.json();
 async function request(path,params={}){
  const url=new URL('https://www.googleapis.com/drive/v3/'+path); for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
  const res=await fetch(url,{headers:{Authorization:'Bearer '+access_token},signal:AbortSignal.timeout(60000)});
  if(!res.ok)throw Error('Drive request failed: HTTP '+res.status+' ('+path.split('/')[0]+')');
  return res;
 }
 async function children(id){
  const files=[];let pageToken;
  do{const data=await(await request('files',{q:"'"+id.replace(/'/g,"\\'")+"' in parents and trashed = false",fields:'nextPageToken,files(id,name,mimeType,size)',pageSize:'100',supportsAllDrives:'true',includeItemsFromAllDrives:'true',...(pageToken?{pageToken}:{})})).json();files.push(...data.files);pageToken=data.nextPageToken;}while(pageToken);
  return files;
 }
 const info=await(await request('files/'+encodeURIComponent(root),{fields:'id,name,mimeType',supportsAllDrives:'true'})).json();
 if(info.mimeType!==FOLDER)throw Error('Root ID is not a folder');
 return {root:info,children,exportText:async(id,mime='text/plain')=>(await request('files/'+encodeURIComponent(id)+'/export',{mimeType:mime})).text(),download:async(id)=>Buffer.from(await(await request('files/'+encodeURIComponent(id),{alt:'media',supportsAllDrives:'true'})).arrayBuffer())};
}
export function unique(files,name,mime,required=true){
 const found=files.filter(f=>f.name===name&&(!mime||f.mimeType===mime));
 if(found.length>1)throw Error('Duplicate item: '+name);
 if(!found.length&&required)throw Error('Missing item: '+name);
 return found[0];
}
