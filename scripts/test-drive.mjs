import {connect,FOLDER,unique} from './google-drive.mjs';
const d=await connect(); console.log('[OK] Authentication and root access');
const dirs=await d.children(d.root.id);
for(const [i,name] of ['01 - Film Library','02 - Screening Programs','03 - Website Content','04 - Branding'].entries()){
const f=unique(dirs,name,FOLDER,i===0); if(f)console.log('[OK] '+name+' — '+(await d.children(f.id)).length+' items');else console.log('[OPTIONAL] '+name+' missing');
}
console.log('Connection successful. No content published.');
