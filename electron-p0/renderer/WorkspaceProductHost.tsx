import{useEffect,useState}from'react';
import{ProductWorkspace}from'../../school-workspace/school05/ui/ProductWorkspace';
import type{WorkspaceProductApi}from'../workspace-protocol';
import type{WorkspaceWebApi}from'../workspace-web-protocol';
import{WorkspaceWebHost}from'./WorkspaceWebHost';
export default function WorkspaceProductHost({onClose}:{onClose:()=>void}){
 const apis=window as Window&{electronWorkspace?:WorkspaceProductApi;electronWorkspaceWeb?:WorkspaceWebApi};
 const[qa,setQa]=useState(false);
 useEffect(()=>{let active=true;void apis.electronWorkspace?.status().then(s=>{if(active)setQa(s.mode==='qa'&&s.connected);}).catch(()=>{});return()=>{active=false;};},[apis.electronWorkspace]);
 // Only explicit Main-approved isolated QA retains the old native synthetic screens.
 // Ordinary production always uses the canonical WEB's current server authorization.
 return qa?<ProductWorkspace api={apis.electronWorkspace} onClose={onClose}/>:<WorkspaceWebHost api={apis.electronWorkspaceWeb} onClose={onClose}/>;
}
