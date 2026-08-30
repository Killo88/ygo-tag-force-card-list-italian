import type { Card } from '../types';
import { frameOf, FRAME_LABEL } from '../cardFrame';
import { RARITY_CLASS } from '../rarity';
import { AttributeIcon, TypeIcon, CardTypeIcon, LevelIcon, AtkIcon, DefIcon, BanIcon } from './Icons';

const WIKI = 'https://yugipedia.com/wiki/';
// BASE_URL keeps these correct under the /<repo>/ path GitHub Pages serves from.
const IMG = `${import.meta.env.BASE_URL}img/cards/`;


/** ATK/DEF of "?" is stored as -1 by the build step. */
const stat = (v: number | null | undefined) => (v == null ? '—' : v < 0 ? '?' : String(v));

export default function CardDetail({ card, onClose, onSelectPack }: {
  card: Card;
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
      <h3 className={`frame-${frameOf(card)}`}>{card.name}</h3>
      <div className="id">
        <span className="num">#{card.id}</span>
        {card.gameOriginal && <span className="tag tag-accent">Game Original</span>}
        {!card.hasGamePage && (
          <span className="tag" title="Stats came from the card's general Yugipedia page, not a Tag Force 1 page">
            generic wiki data
          </span>
        )}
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
        <dt>Ban status</dt>
        <dd>
          <span className={`badge ban-${card.banStatus}`}>
            <BanIcon status={card.banStatus} />{card.banStatus}
          </span>
        </dd>
        {card.banStatusGameOriginal !== card.banStatus && (
          <>
            <dt title="The alternate in-game Forbidden/Limited list">Alt list</dt>
            <dd>
              <span className={`badge ban-${card.banStatusGameOriginal}`}>
                <BanIcon status={card.banStatusGameOriginal} />{card.banStatusGameOriginal}
              </span>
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
              <span className="kind" aria-hidden="true">{s.type === 'pack' ? '\u25A4' : '\u2726'}</span>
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
            <span className="go" aria-hidden="true">→</span>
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
        <a href={`${WIKI}${encodeURIComponent(card.wikiPage)}`} target="_blank" rel="noreferrer">Yugipedia ↗</a>
        <a href={`https://ygoprodeck.com/card/?search=${encodeURIComponent(card.name)}`} target="_blank" rel="noreferrer">YGOPRODeck ↗</a>
      </div>
    </aside>
  );
}
