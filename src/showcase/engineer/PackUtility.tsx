import { useState } from 'react';
import { loadPackFiles, packToJson } from '../lib/artistPack';
import { describeFile } from '../lib/inspect';
import { useShowcase } from '../state';
import { Page, Pill } from '../ui';

/**
 * Engineering utility: import a prepared artist pack folder, or export the artist's
 * details as artist.json. Artists never see or need this.
 */
export function PackUtility() {
  const sc = useShowcase();
  const { state } = sc;
  const [msg, setMsg] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true);
    setMsg(undefined);
    try {
      const loaded = await loadPackFiles([...list]);
      sc.setPack(loaded.pack);
      if (loaded.master) await sc.setMaster(loaded.master, await describeFile(loaded.master), 'pack');
      setMsg(`Imported ${loaded.pack.artist.name}${loaded.master ? ' with master' : ''}.${loaded.missing.length ? ` Missing: ${loaded.missing.join(', ')}.` : ''} The artist confirms details and rights in their own view.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function exportJson() {
    if (!state.pack) return;
    const blob = new Blob([JSON.stringify(packToJson(state.pack), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'artist.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <Page eyebrow="Engineering utility" title="Artist pack import / export" lede="Optional. Artists onboard by uploading their master; VinylMode builds this record for them. Use this to prepare a session in advance or to hand details to the VinylCode team.">
      <section className="v3-card">
        <div className="v3-row"><h2>Export</h2>{state.pack ? <Pill tone="good">{state.pack.artist.name}</Pill> : <Pill>No artist yet</Pill>}</div>
        <p className="v3-muted">Downloads the artist's confirmed details as artist.json. Artwork and audio are not included. Keep the file off the public repository.</p>
        <div className="v3-actions"><button type="button" className="v3-btn" disabled={!state.pack} onClick={exportJson}>Download artist.json</button></div>
      </section>
      <section className="v3-card">
        <h2>Import</h2>
        <p className="v3-muted">A folder with artist.json, artwork and, optionally, the master. This replaces the current session. Rights are always confirmed by the artist.</p>
        <div className="v3-actions">
          <label className="v3-btn">
            {busy ? 'Importing…' : 'Choose pack folder'}
            <input type="file" multiple hidden
              webkitdirectory=""
              onChange={(e) => void onFiles(e.target.files)} />
          </label>
          <label className="v3-btn">
            Choose pack files
            <input type="file" multiple hidden accept=".json,image/*,.wav,.aif,.aiff,.flac" onChange={(e) => void onFiles(e.target.files)} />
          </label>
        </div>
        {msg && <p className="v3-status" role="status">{msg}</p>}
      </section>
    </Page>
  );
}
