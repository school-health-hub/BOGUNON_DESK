import {createRoot} from 'react-dom/client';
import {NewsletterStudio} from '../../../src/newsletter/NewsletterStudio';
import '../../../src/styles/base.css';
import '../../../electron-p0/renderer/soft-rose.css';
import '../../../electron-p0/renderer/td2-workspace.css';
import '../../../electron-p0/renderer/design-07.css';
import '../../../electron-p0/renderer/native-workspace.css';
createRoot(document.getElementById('root')!).render(<main style={{padding:16,maxWidth:1400,margin:'auto'}}><NewsletterStudio onClose={()=>{}}/></main>);
