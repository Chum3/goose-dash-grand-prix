import type { SettlementResult } from '../data/types';

export interface SettlementCallbacks {
  onBackToLobby: () => void;
  onPlayAgain: () => void;
}

export function renderSettlementView(
  root: HTMLElement,
  res: SettlementResult,
  cb: SettlementCallbacks,
): void {
  const { run, headline, rank, comments } = res;
  const isCaught = run.outcome === 'caught';
  const photo = run.bestPhoto;

  const lines: { label: string; value: string; cls: string }[] = [];
  if (isCaught) {
    lines.push({
      label: '保底安抚费（失败不白打 · 按潜入惊吓进度发放）',
      value: `+¥${res.consolationFee}`,
      cls: 'pos',
    });
  } else {
    lines.push({
      label: `照片分 (${photo?.score.totalScore ?? 0}) × 词条总倍率 (×${run.contract.totalMultiplier.toFixed(2)})`,
      value: `+¥${res.basePhotoIncome}`,
      cls: 'pos',
    });
    if (res.viralBonus > 0) {
      lines.push({ label: '🔥 碎花瓶惊恐爆款补贴', value: `+¥${res.viralBonus}`, cls: 'bonus' });
    }
    if (res.lootBonus > 0) {
      lines.push({
        label: `🐱 顺手牵羊「${run.contract.stage.lootName}」`,
        value: `+¥${res.lootBonus}`,
        cls: 'bonus',
      });
    }
    if (res.conscienceBonus > 0) {
      lines.push({ label: '🧾 查明乌龙收据 · 良心奖金', value: `+¥${res.conscienceBonus}`, cls: 'bonus' });
    }
    if (res.propertyDamagePenalty > 0) {
      lines.push({
        label: `🏺 公物赔款（碎花瓶 ×${run.brokenVasesCount}）`,
        value: `-¥${res.propertyDamagePenalty}`,
        cls: 'neg',
      });
    }
    if (res.awkwardPenalty > 0) {
      lines.push({ label: '😅 未查明惊喜收据 · 乌龙误伤费', value: `-¥${res.awkwardPenalty}`, cls: 'neg' });
    }
  }

  if (res.stuntBonus > 0) {
    lines.push({
      label: `🎬 达成整蛊剧本赏金（×${run.completedStunts?.length ?? 0}）`,
      value: `+¥${res.stuntBonus}`,
      cls: 'bonus',
    });
  }

  if (res.challengeBonus > 0) {
    lines.push({
      label: `🏆 新达成挑战奖金（×${res.newlyCompletedChallenges.length}）`,
      value: `+¥${res.challengeBonus}`,
      cls: 'bonus',
    });
  }

  root.innerHTML = `
    <div class="settlement-backdrop">
      <article class="tabloid-paper spin-in">
        <header class="paper-masthead">
          <div class="paper-meta-row">
            <span>${run.contract.stage.code} · ${run.contract.stage.name}</span>
            <span>深夜狗仔周刊 · EXTRA! EXTRA!</span>
            <span>用时 ${run.durationSec} 秒</span>
          </div>
          <div class="paper-divider"></div>
          <div class="headline-wrap">
            <div class="rank-seal rank-${rank === '翻车王' ? 'fail' : rank.replace('+', 'plus')}">${rank}</div>
            <div class="paper-stamp stamp-slam ${isCaught ? 'caught' : ''}">${headline.stamp}</div>
            ${res.isNewHeadline ? `<span class="new-badge">✨ 新收录图鉴头条！</span>` : ''}
            <h1 class="paper-headline">${headline.title}</h1>
            <p class="paper-subtitle">${headline.subtitle}</p>
          </div>
        </header>

        <section class="paper-body">
          <div class="paper-photo-col">
            <div class="photo-frame" id="settlement-photo-frame">
              ${
                photo?.dataUrl
                  ? `<img id="settlement-cover-img" src="${photo.dataUrl}" alt="现场实拍" />`
                  : `<div class="photo-missing">
                      <div class="missing-icon">${isCaught ? '💥📷' : '🤷‍♂️📷'}</div>
                      <p>${isCaught ? '相机被抢走，储存卡惨遭物理超度' : '本局一张照片都没拍，版面只能开天窗'}</p>
                    </div>`
              }
              <div class="photo-caption">
                <span>${run.contract.stage.icon} ${run.contract.stage.name} · 独家直击</span>
                <strong id="settlement-cover-score">${photo ? `成片评分：${photo.score.totalScore} 分` : '无有效底片'}</strong>
              </div>
            </div>

            <div class="score-chips" id="settlement-score-chips">
              ${photo && photo.score.labels.length > 0 ? photo.score.labels.map((l) => `<span class="score-chip">${l}</span>`).join('') : ''}
            </div>

            ${
              run.allPhotos && run.allPhotos.length > 1
                ? `
              <div class="film-strip-bar">
                <span class="film-strip-lbl">🎞️ 本局胶卷（点击切换头版封面）</span>
                <div class="film-thumbs">
                  ${run.allPhotos
                    .map(
                      (p, idx) => `
                    <button class="film-thumb ${p === photo ? 'active' : ''}" data-film-idx="${idx}">
                      <img src="${p.dataUrl}" alt="第${idx + 1}张" />
                      <span>${p.score.totalScore}分</span>
                    </button>
                  `,
                    )
                    .join('')}
                </div>
              </div>
            `
                : ''
            }

            <!-- Dynamic Netizen Hot Comments -->
            <div class="comments-box">
              <h4>🔥 热搜网友神评</h4>
              ${comments
                .map(
                  (c) => `
                <div class="comment-item">
                  <span class="cm-avatar">${c.avatar}</span>
                  <div class="cm-body">
                    <div class="cm-user"><strong>${c.user}</strong> <span>👍 ${c.likes.toLocaleString()}</span></div>
                    <p>${c.text}</p>
                  </div>
                </div>
              `,
                )
                .join('')}
            </div>
          </div>

          <div class="paper-ledger-col">
            <div class="ledger-card">
              <h3>💰 本局收支明细</h3>
              <ul class="ledger-list">
                ${lines
                  .map(
                    (l) => `
                  <li class="ledger-row ${l.cls}">
                    <span>${l.label}</span>
                    <strong>${l.value}</strong>
                  </li>
                `,
                  )
                  .join('')}
              </ul>
              <div class="ledger-total ${res.finalIncome >= 0 ? 'pos' : 'neg'}">
                <span>最终结算收入</span>
                <strong id="rolling-income">¥0</strong>
              </div>
              <div class="ledger-balance">当前总资金：<strong>¥${res.newTotalCash.toLocaleString()}</strong></div>
            </div>

            ${
              res.newlyCompletedChallenges.length > 0
                ? `
              <div class="unlock-card">
                <h4>🏆 新达成挑战！</h4>
                ${res.newlyCompletedChallenges
                  .map(
                    (ch) => `
                  <div class="unlock-item">
                    <span>${ch.icon} <strong>${ch.name}</strong></span>
                    <span class="unlock-bonus">+¥${ch.reward}</span>
                  </div>
                `,
                  )
                  .join('')}
              </div>
            `
                : ''
            }

            <div class="settlement-actions">
              <button class="btn-secondary" id="btn-settle-lobby">📋 返回整备台</button>
              <button class="btn-primary" id="btn-settle-again">🔄 再来一局</button>
            </div>
          </div>
        </section>
      </article>
    </div>
  `;

  // Rolling Cash Counter Animation!
  const incomeEl = root.querySelector('#rolling-income');
  if (incomeEl) {
    const target = res.finalIncome;
    const start = performance.now();
    const dur = 680;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = Math.round(target * eased);
      incomeEl.textContent = `${cur >= 0 ? '+' : ''}¥${cur.toLocaleString()}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  root.querySelector('#btn-settle-lobby')?.addEventListener('click', () => cb.onBackToLobby());
  root.querySelector('#btn-settle-again')?.addEventListener('click', () => cb.onPlayAgain());

  // Multi-Photo Film Strip Cover Selector!
  if (run.allPhotos && run.allPhotos.length > 1) {
    const coverImg = root.querySelector<HTMLImageElement>('#settlement-cover-img');
    const coverScore = root.querySelector<HTMLElement>('#settlement-cover-score');
    const chipsEl = root.querySelector<HTMLElement>('#settlement-score-chips');
    root.querySelectorAll<HTMLButtonElement>('[data-film-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = run.allPhotos?.[Number(btn.dataset.filmIdx)];
        if (!picked) return;
        root.querySelectorAll('.film-thumb').forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        if (coverImg) coverImg.src = picked.dataUrl;
        if (coverScore) coverScore.textContent = `成片评分：${picked.score.totalScore} 分`;
        if (chipsEl) {
          chipsEl.innerHTML = picked.score.labels.map((l) => `<span class="score-chip">${l}</span>`).join('');
        }
      });
    });
  }
}
