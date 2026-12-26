import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import {researchHandler} from './api/research-chapters.js';
export default defineConfig(({mode})=>{
 const env={...process.env,...loadEnv(mode,process.cwd(),'')};
 const middleware={name:'local-research-api',configureServer(server){server.middlewares.use('/api/research-chapters',(req,res)=>void researchHandler(req,res,env));},configurePreviewServer(server){server.middlewares.use('/api/research-chapters',(req,res)=>void researchHandler(req,res,env));}};
 return {plugins:[react(),middleware],server:{host:'127.0.0.1'}};
});
