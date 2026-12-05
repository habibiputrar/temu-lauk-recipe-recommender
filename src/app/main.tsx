import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import '../styles/app.css';
import '../features/recipe-chat/chat.css';

createRoot(document.getElementById('root')!).render(<BrowserRouter><App /></BrowserRouter>);
