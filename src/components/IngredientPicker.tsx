import { useId, useState } from 'react';
import { Search } from 'lucide-react';
import type { Ingredient } from '../types/data';
import { normalizeSearch } from '../features/recommendations/rank';

export function IngredientPicker({ ingredients, omit = [], onPick, label, placeholder = 'Tambah bahan' }: {
  ingredients: Ingredient[]; omit?: string[]; onPick: (id: string) => void; label: string; placeholder?: string;
}) {
  const id = useId();
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = normalizeSearch(input);
  const options = query ? ingredients.filter(item =>
    !omit.includes(item.id) && [item.name, ...item.aliases].some(name => normalizeSearch(name).includes(query)),
  ).sort((a, b) => Number(!normalizeSearch(a.name).startsWith(query)) - Number(!normalizeSearch(b.name).startsWith(query))).slice(0, 8) : [];
  const visible = open && !!query;
  function pick(value: string) {
    onPick(value);
    setInput('');
    setOpen(false);
    setActive(0);
  }

  return <div className="picker">
    <label className="sr-only" htmlFor={id}>{label}</label>
    <Search size={19} aria-hidden="true" />
    <input id={id} value={input} placeholder={placeholder} role="combobox" autoComplete="off"
      aria-expanded={visible && !!options.length} aria-autocomplete="list"
      aria-controls={visible && options.length ? id + '-options' : undefined}
      aria-activedescendant={visible && options[active] ? id + '-' + active : undefined}
      onChange={event => { setInput(event.target.value); setActive(0); setOpen(true); }}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
      onKeyDown={event => {
        if (event.key === 'Escape' && visible) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setOpen(true);
          if (options.length) setActive(index => !visible ? 0 :
            (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
        }
        if (event.key === 'Enter' && visible) {
          event.preventDefault();
          if (options[active]) pick(options[active].id);
        }
      }} />
    {visible && (options.length ?
      <ul className="options" role="listbox" id={id + '-options'} aria-label={label}>
        {options.map((item, index) => <li key={item.id} role="option" id={id + '-' + index}
          aria-selected={index === active} onMouseDown={event => event.preventDefault()}
          onMouseEnter={() => setActive(index)} onClick={() => pick(item.id)}>{item.name}</li>)}
      </ul> : <p className="options no-options" role="status">Bahan tidak ditemukan.</p>)}
  </div>;
}
