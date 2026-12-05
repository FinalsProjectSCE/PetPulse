// Bars 3-7: the "?" medallion IS the add form's avatar (anchor cut). Pull back; the I-beam clicks
// into Name, "Biscuit" types and the avatar becomes "B"; the other fields land at uneven gaps;
// Save opens Biscuit's passport. Then Miso's form, Save, and My pets with both passport cards.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { C, FONT } from '../brand/tokens';
import { E, fd, prog } from '../lib/anim';
import { ACT, CUE } from '../timeline';
import { box, BX, mid, rect } from '../app/plates';
import { CursorLayer, frameBox, framePt, MedallionOver, Region, takeOver, track, World } from '../app/Stage';
import { OPEN_SIZE } from './Open';

const L = (abs: number) => abs - ACT.pets.from;

const AVATAR = box('pet1-form-empty', 'avatar');
const NAME = box('pet1-form-empty', 'name');
const NAME_TEXT = 'Biscuit';
/** Typing: a name typed by hand, about 17 characters/s, finished well before the fields land. */
export const TYPING = { dur: 24, ease: E.linear };
/** Uneven landing gaps for breed, birth date and weight after the name (two-beat cascade). */
const FIELD_AT = [0, 15, 33];
const FIELDS = ['breed', 'birth', 'weight'] as const;

const FORM = frameBox(box('pet1-form-empty', 'form'), 0.86);
const HERO = frameBox(rect(345, 195, 540, 150), 0.8);
// the record's sections, framed below the hero so the 3D collar tag (its enamel is not ours) stays out of shot
const TABS = framePt({ x: 856, y: 735 }, 1.62);
const CARDS = frameBox(rect(336, 218, 1040, 333), 0.86);
const SAVE = mid(box('pet1-form-empty', 'save'));

export const Pets: React.FC = () => {
  const f = useCurrentFrame();
  const shot = track(f, framePt(mid(AVATAR), OPEN_SIZE / AVATAR.width), [
    { at: 0, dur: 84, to: FORM },
    { at: L(CUE.passport), dur: 72, to: HERO },
    { at: L(CUE.passportTabs), dur: 72, to: TABS },
    { at: L(CUE.toMiso), dur: 54, to: FORM, ease: E.whip },
    { at: L(CUE.dashboard), dur: 66, to: CARDS },
    { at: L(CUE.missoCard) + 66, dur: ACT.pets.dur - L(CUE.missoCard) - 66, to: { ...CARDS, k: CARDS.k * 1.03 }, ease: E.dolly },
  ]);

  const typed = fd(NAME_TEXT.length * prog(f, L(CUE.typeName), L(CUE.typeName) + TYPING.dur, TYPING.ease));
  const typedDone = f >= L(CUE.typeName) + TYPING.dur + 6;
  const focus = prog(f, L(CUE.nameClick) - 1, L(CUE.nameClick) + 4, E.ui);
  // caret: hard blink steps of 18/16/24 f after the click, then it rides the typed text
  const sinceClick = f - L(CUE.nameClick);
  const caretOn = sinceClick >= 0 && !typedDone && (typed > 0 || sinceClick % 34 < 18);
  const caretX = NAME.x + 15 + (typed > 0 ? 7.6 * typed : 0); // Inter 16 px advances about 7.6 px a glyph here

  const plates = [
    { at: 0, name: 'pet1-form-empty' as const },
    { at: L(CUE.passport), name: 'pet1-passport' as const },
    { at: L(CUE.toMiso), name: 'pet2-form-filled' as const, fade: 8 },
    { at: L(CUE.dashboard), name: 'owner-two-pets' as const },
  ];
  const onForm1 = f < L(CUE.passport) + 10;
  const card2 = box('owner-two-pets', 'card2');
  const cardIn = prog(f, L(CUE.missoCard) - 18, L(CUE.missoCard), E.out);

  return (
    <>
      <World shot={shot} plates={plates} frame={f}>
        {onForm1 && (
          <>
            {/* focus ring: the field sharpens on the click */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: NAME.width, height: NAME.height, borderRadius: 12, boxShadow: `0 0 0 2px ${C.teal}`, opacity: focus * (1 - prog(f, L(CUE.fields), L(CUE.fields) + 8, E.smooth)), transform: `translate(${NAME.x}px, ${NAME.y}px)` }} />
            {/* the name as it is typed, set like the app's input (Inter 16 px, ink) */}
            {!typedDone && typed > 0 && (
              <div data-ui="pet-name" style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${NAME.x + 15}px, ${NAME.y + 12}px)`, fontFamily: FONT.text, fontSize: 16, lineHeight: '22px', color: C.ink, whiteSpace: 'pre' }}>
                {NAME_TEXT.slice(0, typed)}
              </div>
            )}
            {caretOn && <div style={{ position: 'absolute', left: 0, top: 0, width: 1.5, height: 20, background: C.ink, transform: `translate(${caretX}px, ${NAME.y + 13}px)` }} />}
            {typedDone && <Region plate="pet1-form-filled" src={NAME} />}
            {/* the avatar takes the pet's initial on the first key */}
            <Region plate="pet1-form-filled" src={AVATAR} opacity={prog(f, L(CUE.typeName), L(CUE.typeName) + 4, E.smooth)} radius={AVATAR.width / 2} />
            {FIELDS.map((k, i) => (
              <Region key={k} plate="pet1-form-filled" src={box('pet1-form-filled', k)} opacity={prog(f, L(CUE.fields) + FIELD_AT[i], L(CUE.fields) + FIELD_AT[i] + 6, E.smooth)} />
            ))}
          </>
        )}
        {f >= L(CUE.dashboard) && (
          <>
            {/* Miso's card is not there yet: the empty slot to its right covers it, then the card rises */}
            <Region plate="owner-two-pets" src={BX.cardGap} at={{ x: card2.x, y: card2.y }} opacity={cardIn < 1 ? 1 : 0} />
            <Region plate="owner-two-pets" src={card2} opacity={cardIn} dy={(1 - cardIn) * 28} />
          </>
        )}
      </World>
      <MedallionOver shot={shot} avatar={AVATAR} letter="?" opacity={f < 60 ? takeOver(shot.k) : 0} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.nameClick) - 44, hide: L(CUE.typeName) + 4, path: [{ at: 0, p: { x: 930, y: 640 } }, { at: L(CUE.nameClick) - 6, p: { x: NAME.x + 130, y: NAME.y + 24 } }], clicks: [L(CUE.nameClick)], beam: [L(CUE.nameClick) - 14, 999] }} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.fieldsDone), hide: L(CUE.save1) + 14, path: [{ at: L(CUE.fieldsDone), p: { x: 760, y: 560 } }, { at: L(CUE.save1) - 4, p: SAVE }], clicks: [L(CUE.save1)] }} />
      <CursorLayer frame={f} shot={shot} plan={{ show: L(CUE.toMiso) + 8, hide: L(CUE.save2) + 14, path: [{ at: L(CUE.toMiso) + 8, p: { x: 900, y: 560 } }, { at: L(CUE.save2) - 4, p: SAVE }], clicks: [L(CUE.save2)] }} />
    </>
  );
};
