import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Send, X } from 'lucide-react';
import { FavoriteButton, RecipeImage } from '../../components/RecipeCard';
import type { Dataset, Favorite, PantryItem, Recipe } from '../../types/data';
import { greeting, matchedIngredientIds, messageLimit, newConversation, replyTo } from './conversation';
import type { Match } from '../recommendations/rank';

const examples = ['Aku punya telur dan tahu', 'Cari resep tanpa santan', 'Pakai bahan dari isi dapur'];
type ChatMessage = { author: 'assistant' | 'user'; text: string; results?: Match[]; steps?: string[]; availableIds?: string[] };
type Props = {
  open: boolean;
  onClose: () => void;
  dataset?: Dataset;
  failed: boolean;
  retry: () => void;
  pantry: PantryItem[];
  favorites: Favorite[];
  toggleFavorite: (id: string) => void;
};

function initialMessages(): ChatMessage[] {
  return [{ author: 'assistant', text: greeting }];
}

function detailPath(recipe: Recipe, availableIds: string[]) {
  const params = new URLSearchParams();
  availableIds.forEach(id => params.append('bahan', id));
  return '/resep/' + recipe.id + (params.size ? '?' + params : '');
}

export function ChatPanel({ open, onClose, dataset, failed, retry, pantry, favorites, toggleFavorite }: Props) {
  const [conversation, setConversation] = useState(newConversation);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (!panel) return;
    if (!open) {
      if (panel.open) panel.close();
      return;
    }
    if (!panel.open) {
      panel.showModal();
      title.current?.focus({ preventScroll: true });
    }
    const viewport = window.visualViewport;
    if (!viewport) return;
    const sync = () => {
      panel.style.setProperty('--chat-viewport-height', viewport.height + 'px');
      panel.style.setProperty('--chat-viewport-top', viewport.offsetTop + 'px');
    };
    sync();
    viewport.addEventListener('resize', sync);
    viewport.addEventListener('scroll', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      viewport.removeEventListener('scroll', sync);
    };
  }, [open]);

  useEffect(() => {
    const area = log.current;
    const latest = area?.querySelectorAll('.chat-turn').item(messages.length - 1);
    if (!open || !area || !latest) return;
    const offset = latest.getBoundingClientRect().top - area.getBoundingClientRect().top;
    area.scrollTop += offset - 12;
  }, [messages, open]);

  function reset() {
    setConversation(newConversation());
    setMessages(initialMessages());
    setInput('');
    (dataset ? inputRef.current : title.current)?.focus();
  }

  function send(text: string) {
    if (!dataset || !text.trim() || text.length > messageLimit) return;
    const reply = replyTo(text, conversation, dataset, pantry.map(item => item.ingredientId));
    if (reply.reset) {
      reset();
      return;
    }
    const availableIds = matchedIngredientIds(dataset, reply.state);
    setConversation(reply.state);
    setMessages(previous => [...previous, { author: 'user', text: text.trim() },
      { author: 'assistant', text: reply.text, results: reply.results, steps: reply.steps, availableIds }]);
    setInput('');
    if (reply.openRecipe) {
      navigate(detailPath(reply.openRecipe, availableIds), { state: { from: location.pathname + location.search } });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(input);
  }

  const names = new Map(dataset?.ingredients.map(item => [item.id, item.name]));
  const tooLong = input.length > messageLimit;
  return <dialog id="tanya-resep-panel" className="recipe-chat" ref={dialog}
    aria-labelledby="tanya-resep-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="chat-header">
      <h2 id="tanya-resep-title" ref={title} tabIndex={-1}>Tanya Resep</h2>
      <div className="chat-header-actions">
        <button className="text-button" type="button" onClick={reset}>Percakapan baru</button>
        <button className="icon-button" type="button" aria-label="Tutup Tanya Resep" onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
    <div className="chat-log" ref={log} role="log" aria-label="Percakapan Tanya Resep" aria-live="polite">
      {messages.map((item, index) => <div key={index} className={'chat-turn chat-turn-' + item.author}>
        <p className="chat-message"><span className="sr-only">{item.author === 'user' ? 'Kamu: ' : 'Tanya Resep: '}</span>{item.text}</p>
        {item.steps && <ol className="chat-steps">{item.steps.map((step, position) => <li key={position}>{step}</li>)}</ol>}
        {item.results && <ol className="chat-results" aria-label="Pilihan resep">
          {item.results.map(({ recipe, matched, missing }, position) => <li key={recipe.id} className="chat-recipe">
            <div className="chat-recipe-image"><RecipeImage recipe={recipe} /></div>
            <div className="chat-recipe-content">
              <h3>{position + 1}. {recipe.title}</h3>
              <p>Kamu punya {matched.length} dari {matched.length + missing.length} bahan.</p>
              <p>{missing.length ? 'Perlu tambahan: ' + missing.map(id => names.get(id) ?? id).join(', ') + '.' : 'Semua bahan tersedia.'}</p>
              <Link className="button secondary" to={detailPath(recipe, item.availableIds ?? [])}
                state={{ from: location.pathname + location.search }}
                onClick={() => setConversation(previous => ({ ...previous, selectedRecipeId: recipe.id }))}>
                Lihat resep<span className="sr-only"> {recipe.title}</span>
              </Link>
            </div>
            <FavoriteButton recipe={recipe} saved={favorites.some(favorite => favorite.recipeId === recipe.id)} toggle={toggleFavorite} compact />
          </li>)}
        </ol>}
      </div>)}
      {failed && <div className="chat-data-error" role="alert">
        <p>Data resep belum bisa dimuat.</p>
        <button className="button secondary" type="button" onClick={retry}>Coba lagi</button>
      </div>}
      {!dataset && !failed && <p role="status">Memuat data resep…</p>}
      {dataset && messages.length === 1 && <div className="chat-examples" role="group" aria-label="Contoh pesan">
        {examples.map(example => <button className="button secondary" type="button" key={example} onClick={() => send(example)}>
          {example}
        </button>)}
      </div>}
    </div>
    <form className="chat-composer" onSubmit={submit}>
      {tooLong && <p className="chat-length-error" id="chat-length" role="alert">Maksimal {messageLimit} karakter per pesan.</p>}
      <label className="sr-only" htmlFor="chat-input">Pesan Tanya Resep</label>
      <input id="chat-input" ref={inputRef} type="text" value={input} disabled={!dataset}
        maxLength={messageLimit + 1} autoComplete="off" placeholder="Contoh: ayam dan tahu, tanpa santan"
        aria-describedby={tooLong ? 'chat-length' : undefined} aria-invalid={tooLong || undefined}
        onChange={event => setInput(event.target.value)} />
      <button className="button primary" type="submit" aria-label="Kirim pesan" disabled={!dataset || !input.trim() || tooLong}>
        <Send size={19} aria-hidden="true" />
      </button>
    </form>
  </dialog>;
}
