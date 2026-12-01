const need=(k:string)=>{const v=process.env[k];if(!v)throw new Error(`Missing env ${k}`);return v};
export const config={port:Number(process.env.PORT||3000),db:need('DATABASE_URL'),secret:need('SESSION_SECRET'),origin:process.env.CLIENT_ORIGIN||'*'};
