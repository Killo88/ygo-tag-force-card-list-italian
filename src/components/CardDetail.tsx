import type { Card } from '../types';
import { frameOf, FRAME_LABEL } from '../cardFrame';
import { RARITY_CLASS } from '../rarity';
import { AttributeIcon, TypeIcon, CardTypeIcon, LevelIcon, AtkIcon, DefIcon, BanIcon, SourceIcon } from './Icons';

const WIKI = 'https://yugipedia.com/wiki/';
// BASE_URL keeps these correct under the /<repo>/ path GitHub Pages serves from.
const IMG = `${import.meta.env.BASE_URL}img/cards/`;


/** ATK/DEF of "?" is stored as -1 by the build step. */
const stat = (v: number | null | undefined) => (v == null ? '—' : v < 0 ? '?' : String(v));

export default function CardDetail({ card, isFavourite, onToggleFavourite, onClose, onSelectPack }: {
  card: Card;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  onClose: () => void;
  /** Filter the card list to a pack. Only pack sources are actionable. */
  onSelectPack: (packName: string) => void;
}) {
  const monsterLine = [card.race, ...(card.monsterTypes ?? [])].filter(Boolean).join(' / ');

  return (
    <aside className="detail">
      <button className="close" onClick={onClose} aria-label="Close">×</button>
      <img
        className="cardart"
        src={`${IMG}${card.id}.webp`}
        alt={`${card.name} as rendered in-game`}
        width={108}
        height={152}
        loading="lazy"
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
      />
      <h3 className={`frame-${frameOf(card)}`}>{card.name}
        <button className={`fav${isFavourite ? ' on' : ''}`} onClick={onToggleFavourite}
          aria-pressed={isFavourite} aria-label="Favourite"
          title={isFavourite ? 'Remove from favourites' : 'Add to favourites'}>
          {isFavourite ? '★' : '☆'}
        </button>
      </h3>
      {card.nameIt && <div className="name-it" lang="it">{card.nameIt}</div>}
      <div className="id">
        <span className="num">#{card.id}</span>
        {card.gameOriginal && <span className="tag tag-accent">Game Original</span>}
      </div>

      <dl>
        <dt>Type</dt>
        <dd className={`frame-${frameOf(card)}`} title={`${FRAME_LABEL[frameOf(card)]} frame`}>
          {/* Monsters show only their Type icon here: the frame is already
              carried by the heading colour, so a frame swatch would repeat it.
              Spells and Traps keep theirs, which is their property symbol. */}
          {card.cardType === 'Monster'
            ? <><TypeIcon race={card.race} />{monsterLine}</>
            : <><CardTypeIcon card={card} />{`${card.spellTrapType} ${card.cardType}`}</>}
        </dd>
        {card.cardType === 'Monster' && (
          <>
            <dt>Attribute</dt>
            <dd className={card.attribute ? `attr-${card.attribute}` : ''}>
              <AttributeIcon attribute={card.attribute} />{card.attribute}
            </dd>
            <dt>Level</dt><dd><LevelIcon />{card.level}</dd>
            <dt>ATK / DEF</dt>
            <dd><AtkIcon />{stat(card.atk)}<span className="sep" /><DefIcon />{stat(card.def)}</dd>
          </>
        )}
        <dt>Ban Status</dt>
        <dd className={`ban ban-${card.banStatus}`}>
          <BanIcon status={card.banStatus} />{card.banStatus}
        </dd>
        {card.banStatusGameOriginal !== card.banStatus && (
          <>
            <dt title="The alternate in-game Forbidden/Limited list">Alt list</dt>
            <dd className={`ban ban-${card.banStatusGameOriginal}`}>
              <BanIcon status={card.banStatusGameOriginal} />{card.banStatusGameOriginal}
            </dd>
          </>
        )}
        {card.password && (<><dt>Password</dt><dd className="mono">{card.password}</dd></>)}
      </dl>

      {card.text && <div className="cardtext">{card.text}</div>}

      <h4>How to obtain ({card.sources.length})</h4>
      {card.sources.map((s, i) => {
        const body = (
          <>
            <div className="nm">
              <span className="kind"><SourceIcon kind={s.type} /></span>
              <span className="label">{s.name}</span>
              {s.rarity && (
                <span className={`badge rarity ${RARITY_CLASS[s.rarity] ?? ''}`}>{s.rarity}</span>
              )}
            </div>
            {(s.unlock || s.detail) && <div className="meta">{s.unlock ?? s.detail}</div>}
          </>
        );
        return s.type === 'pack' ? (
          <button className="source is-link" key={i} onClick={() => onSelectPack(s.name)}
            title={`Show every card in ${s.name}`}>
            {body}
          </button>
        ) : (
          <div className="source" key={i}>{body}</div>
        );
      })}

      {card.genres.length > 0 && (
        <>
          <h4 style={{ marginTop: 14 }}>Genres</h4>
          <div className="chips">{card.genres.map((g) => <span className="tag" key={g}>{g}</span>)}</div>
        </>
      )}

      <div className="links">
        <a href={`${WIKI}${encodeURIComponent(card.wikiLink)}`} target="_blank" rel="noreferrer">Yugipedia ↗</a>
        <a href={`https://ygoprodeck.com/card/?search=${encodeURIComponent(card.name)}`} target="_blank" rel="noreferrer">YGOPRODeck ↗</a>
      </div>
    </aside>
  );
}
