import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, Check, ShoppingBasket, X } from 'lucide-react';
import { FavoriteButton, RecipeImage } from '../../components/RecipeCard';
import { webUrl } from '../../lib/dataset';
import { expandIngredients } from '../recommendations/rank';
import { recipePhotos } from './photos';
import type { Dataset, PantryItem, Recipe } from '../../types/data';

export function RecipePage({ catalog, recipe, saved, pantry, toggle, addShopping }: {
  catalog: Dataset; recipe: Recipe; saved: boolean; pantry: PantryItem[]; toggle: (id: string) => void;
  addShopping: (items: Recipe['ingredients']) => void;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const available = expandIngredients(catalog, params.has('bahan') ? params.getAll('bahan') : pantry.map(item => item.ingredientId));
  const source = webUrl(recipe.sourceUrl);
  const photo = recipePhotos[recipe.id];
  const cookingKey = 'temulauk:cooking:v1:' + recipe.id;
  const [mode, setMode] = useState(false);
  const [step, setStep] = useState(() => {
    try {
      const savedStep = Number(sessionStorage.getItem(cookingKey));
      return Number.isInteger(savedStep) && savedStep > 0 && savedStep < recipe.steps.length ? savedStep : 0;
    } catch { return 0; }
  });
  const [completed, setCompleted] = useState(false);
  const [picking, setPicking] = useState(false);
  const [choices, setChoices] = useState<number[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (mode && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [mode]);
  useEffect(() => {
    if (mode) stepHeading.current?.focus();
  }, [mode, step]);

  function moveTo(next: number) {
    setStep(next);
    try {
      if (next) sessionStorage.setItem(cookingKey, String(next));
      else sessionStorage.removeItem(cookingKey);
    } catch { /* Resume is optional when browser storage is unavailable. */ }
  }

  const byPosition = recipe.ingredients.filter(row => choices.includes(row.position));
  return <section className="wrap interior">
    {location.state?.from
      ? <button className="back-link text-button" onClick={() => navigate(-1)}>Kembali</button>
      : <Link className="back-link" to={'/' + location.search}>Kembali</Link>}
    <div className="detail-header">
      <div>{recipe.category && <p className="detail-category">{recipe.category}</p>}
        <h1>{recipe.title}</h1>
        {source && <p><a href={source} target="_blank" rel="noreferrer">Sumber resep · LorthGyu</a>
          {' · '}<a href="/data/NOTICE.txt">Lisensi dan atribusi</a></p>}
      </div>
      <FavoriteButton recipe={recipe} saved={saved} toggle={toggle} />
    </div>
    <div className="detail-grid">
      <section className="panel">
        {(photo || webUrl(recipe.imageUrl)) && <div className="detail-media">
          <RecipeImage recipe={recipe} />
          {photo?.source && <p className="photo-credit">
            {photo.author && 'Foto: '}<a href={photo.source} target="_blank" rel="noreferrer">{photo.author ?? 'Sumber gambar'}</a>
            {photo.license && photo.licenseUrl && <> (<a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>)</>}
          </p>}
        </div>}
        <div className="detail-panel-heading"><h2>Bahan</h2><span>{recipe.ingredients.length} item</span></div>
        <ul className="ingredient-lines">{recipe.ingredients.map(row => <li key={row.position}>{row.originalText}
          {available.has(row.ingredientId) && <span className="available">Tersedia</span>}</li>)}</ul>
        {recipe.ingredients.some(row => !available.has(row.ingredientId)) && <button className="button secondary" onClick={() => {
          setChoices(recipe.ingredients.filter(row => !available.has(row.ingredientId)).map(row => row.position));
          setPicking(!picking);
        }}><ShoppingBasket size={18} />Pilih bahan untuk belanja</button>}
        {picking && <fieldset className="shopping-choice"><legend>Bahan yang belum ada</legend>
          {recipe.ingredients.filter(row => !available.has(row.ingredientId)).map(row =>
            <label className="check-row" key={row.position}><input type="checkbox" checked={choices.includes(row.position)}
              onChange={event => setChoices(event.target.checked ? [...choices, row.position] : choices.filter(value => value !== row.position))} />
              {row.originalText}</label>)}
          <button className="button primary" disabled={!choices.length} onClick={() => {
            addShopping(byPosition);
            setPicking(false);
          }}>Tambahkan ke belanja</button>
        </fieldset>}
      </section>
      <section className="panel">
        <div className="section-heading"><div><h2>Langkah memasak</h2><p>{recipe.steps.length} langkah</p></div>
          <button className="button primary" onClick={() => { setCompleted(false); setMode(true); }}>
            <BookOpen size={18} />{step ? 'Lanjut memasak' : 'Mode memasak'}</button></div>
        {completed && <p className="cooking-complete" role="status"><Check size={18} aria-hidden="true" /> Semua langkah selesai.</p>}
        <ol className="steps">{recipe.steps.map(item => <li key={item.position}>{item.instruction}</li>)}</ol>
      </section>
    </div>
    {mode && <dialog className="cooking-dialog" ref={dialog} aria-labelledby="langkah" onClose={() => setMode(false)}>
      <div className="cooking-header"><p>{recipe.title}</p>
        <button className="icon-button" aria-label="Tutup mode memasak" onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <progress value={step + 1} max={recipe.steps.length} aria-label="Progres langkah memasak" />
      <h2 id="langkah" tabIndex={-1} ref={stepHeading}>Langkah {step + 1} dari {recipe.steps.length}</h2>
      <p className="cooking-instruction">{recipe.steps[step].instruction}</p>
      <div className="cooking-actions">
        <button className="button secondary" disabled={!step} onClick={() => moveTo(step - 1)}>Sebelumnya</button>
        {step + 1 < recipe.steps.length ? <button className="button primary" onClick={() => moveTo(step + 1)}>Berikutnya</button>
          : <button className="button primary" onClick={() => {
            moveTo(0);
            setCompleted(true);
            dialog.current?.close();
          }}>Selesai</button>}
      </div>
    </dialog>}
  </section>;
}
