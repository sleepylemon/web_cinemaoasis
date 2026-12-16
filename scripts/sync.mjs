if(process.env.CINEMA_ROOT_FOLDER_ID || process.env.GOOGLE_CREDENTIALS){await import('./sync-films.mjs');}else{console.log('No Drive configuration; using local demo content');}
