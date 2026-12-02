"use client";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import Stamp from "@/components/ui/Stamp";
import { InkLogo } from "@/components/ui/Logo";
import { yen } from "@/lib/betting";
import { tilt, tornClip } from "@/lib/codes";
import { PRIZE_CUT_PCT, type Prize } from "@/lib/prize";
import type { Sponsor } from "@/lib/types";

/** Berapa sponsor (setelah sponsor utama) yang dapat papan besar. Sisanya jadi tiket kecil. */
const BOARDS = 4;

/** Inisial buat sponsor tanpa foto: "Warung Bu Tini" → "WBT", "Alumni Angkatan 19" → "AA19". */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean).slice(0, 4);
  return words.map((w) => (/^\d+$/.test(w) ? w : w[0])).join("").toUpperCase().slice(0, 5) || "?";
}

/** Foto sponsor 3:4. Belum ada foto (atau gagal dimuat) → cap inisial tinta merah. */
function Photo({ s }: { s: Sponsor }) {
  const [broken, setBroken] = useState(false);
  const show = !!s.photo_url && !broken;
  return (
    <span className={"spon-photo" + (show ? "" : " is-seal")}>
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.photo_url!} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
      ) : (
        <span className="spon-seal" aria-hidden="true"><b>{initials(s.name)}</b></span>
      )}
    </span>
  );
}

const pctOf = (amount: number, total: number) => (total > 0 ? Math.max(1, Math.round((amount / total) * 100)) : 0);

/** Porsi sponsor ini dari total uang sponsor. */
function Share({ amount, total }: { amount: number; total: number }) {
  const pct = pctOf(amount, total);
  return (
    <span className="spon-share">
      <span className="spon-bar" aria-hidden="true"><i style={{ "--w": pct / 100 } as React.CSSProperties} /></span>
      <span className="spon-pct">{pct}% dari uang sponsor</span>
    </span>
  );
}

const paper = (key: string, deg = 1.2) => ({ "--tilt": `${tilt(key, deg)}deg`, clipPath: tornClip(key, { top: true, bottom: true }, 5, 16) }) as React.CSSProperties;

/** Urutan sponsor buat dipajang: yang nyumbang uang dari yang terbesar, lalu pendukung barang / jasa. */
const money = (list: Sponsor[]) => list.filter((s) => s.amount > 0);

/**
 * Pita sponsor kayak papan LED di pinggir ring: nama semua sponsor jalan terus.
 * Hiasan aja (namanya ada di bawah), jadi disembunyiin dari pembaca layar. Versi kalem: diam.
 */
export function SponsorBand({ sponsors }: { sponsors: Sponsor[] }) {
  const names = [...money(sponsors), ...sponsors.filter((s) => s.amount <= 0)].map((s) => s.name.trim()).filter(Boolean);
  if (!names.length) return null;
  const chars = names.reduce((n, x) => n + x.length + 4, 0);
  // satu putaran minimal ±90 karakter biar pitanya gak pernah bolong di layar lebar
  const lap = Array.from({ length: Math.max(1, Math.ceil(90 / chars)) }, () => names).flat();
  const run = (key: string) => (
    <ul className="spon-band-lap" key={key}>
      {lap.map((n, i) => <li key={i}>{n}</li>)}
    </ul>
  );
  return (
    <div className="spon-band-wrap" aria-hidden="true">
      <div className="spon-band" style={{ "--dur": `${Math.max(18, Math.round(lap.join("").length * 0.32))}s` } as React.CSSProperties}>
        <div className="spon-band-track">{run("a")}{run("b")}</div>
      </div>
    </div>
  );
}

/**
 * Bagian sponsor: makin gede sumbangannya, makin gede panggungnya.
 * - Sponsor utama: panggung sendiri, foto 3:4 besar disorot lampu + nama raksasa.
 * - 4 sponsor berikutnya: papan kertas, foto 3:4 + nama + jumlah. Sisanya: tiket kecil.
 * - Sponsor tanpa uang (barang / jasa): label "Juga mendukung".
 * - Paling bawah: hitungan hadiah (uang sponsor → hadiah juara).
 */
export default function Sponsors({ sponsors, prize }: { sponsors: Sponsor[]; prize: Prize | null }) {
  const paid = money(sponsors); // udah urut dari yang terbesar
  const kind = sponsors.filter((s) => s.amount <= 0);
  const total = paid.reduce((sum, s) => sum + s.amount, 0);
  const lead = paid[0] ?? null;
  const multi = paid.length > 1;
  // gak ada sponsor uang sama sekali → semua tampil sebagai papan biasa
  const boards = lead ? paid.slice(1, 1 + BOARDS) : kind;
  const stubs = lead ? paid.slice(1 + BOARDS) : [];
  const tags = lead ? kind : [];
  const showMath = !!prize && total > 0 && prize.total > 0;

  return (
    <div className="spon-board">
      {lead && (
        <Reveal className="spon-lead" kind="up">
          <figure className="spon-lead-photo" style={{ "--tilt": `${tilt("lead" + lead.id, 2.4)}deg` } as React.CSSProperties}>
            <span className="tape spon-lead-tape" aria-hidden="true" />
            <Photo s={lead} />
            <Stamp tone="red" tilt={-7} slam className="spon-lead-stamp">{multi ? "Sponsor utama" : "Sponsor resmi"}</Stamp>
          </figure>
          <div className="spon-lead-body">
            <p className="spon-kicker">Didukung oleh</p>
            <h3 className={"spon-lead-name" + (lead.name.trim().length > 12 ? " is-long" : "")}>{lead.name}</h3>
            <p className="spon-lead-amount"><span>Sponsor</span><b>{yen(lead.amount)}</b></p>
            {multi && <Share amount={lead.amount} total={total} />}
          </div>
        </Reveal>
      )}

      {boards.length > 0 && (
        <ul className={"spon-cards" + (boards.length === 1 ? " is-solo" : "")}>
          {boards.map((s, i) => (
            <Reveal as="li" key={s.id} kind="up" delay={Math.min(i + 1, 6) * 80}>
              <article className="spon-card" style={paper("spon" + s.id)}>
                <span className="tape spon-tape" aria-hidden="true" />
                <Photo s={s} />
                <div className="spon-body">
                  <p className="spon-kicker">{s.amount > 0 ? "Didukung oleh" : "Pendukung"}</p>
                  <h3 className={"spon-name" + (s.name.trim().length > 14 ? " is-long" : "")}>{s.name}</h3>
                  {s.amount > 0 ? (
                    <>
                      <p className="spon-amount"><span>Sponsor</span><b>{yen(s.amount)}</b></p>
                      <Share amount={s.amount} total={total} />
                    </>
                  ) : (
                    <p className="spon-amount is-kind"><span>Barang / jasa</span></p>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      )}

      {stubs.length > 0 && (
        <ul className="spon-stubs">
          {stubs.map((s, i) => (
            <Reveal as="li" key={s.id} kind="up" delay={Math.min(i, 6) * 50} className="spon-stub">
              {s.photo_url ? <Photo s={s} /> : <span className="spon-stub-mark" aria-hidden="true">{initials(s.name)}</span>}
              <h3 className="spon-stub-name">{s.name}</h3>
              <span className="spon-stub-amount">
                <b>{yen(s.amount)}</b>
                <small>{pctOf(s.amount, total)}%</small>
              </span>
            </Reveal>
          ))}
        </ul>
      )}

      {tags.length > 0 && (
        <Reveal className="spon-also" kind="fade">
          <h3 className="spon-also-k">Juga mendukung</h3>
          <ul>
            {tags.map((s) => (
              <li key={s.id} className="spon-tag" style={{ "--tilt": `${tilt("tag" + s.id, 1.8)}deg` } as React.CSSProperties}>
                {s.photo_url && <Photo s={s} />}
                <span>{s.name}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {showMath && (
        <Reveal className="spon-math-wrap" kind="up" delay={120}>
          <div className="spon-math" style={{ clipPath: tornClip("receipt", { top: false, bottom: true }, 6, 30) }}>
            <InkLogo />
            <div className="spon-math-main">
              <p className="spon-math-head">Hitungan hadiah</p>
              <dl>
                <div className="is-spon"><dt>Uang sponsor</dt><dd>{yen(prize!.sponsors)}</dd></div>
                <div><dt>Uang pendaftaran</dt><dd><span aria-hidden="true">+ </span>{yen(prize!.registration)}</dd></div>
                <div className="is-cut"><dt>Kas panitia {PRIZE_CUT_PCT}%</dt><dd><span aria-hidden="true">− </span>{yen(prize!.cut)}</dd></div>
                <div className="is-total"><dt>Hadiah juara</dt><dd><span aria-hidden="true">= </span>{yen(prize!.total)}</dd></div>
              </dl>
            </div>
            <a className="spon-math-link" href="#juara">Lihat pembagian juara</a>
          </div>
        </Reveal>
      )}
    </div>
  );
}
