(function () {
	function toolsGpsAdminInit() {
	let dataContainer = '',
		listFileds = 0,
		lastElementContainer = '',
		idNextElement,
		keyNextElement,
		randomNumber = '',
		templateField = '',
		roleLinkCssStyles = (window.ToolsGpsAdminConfig && window.ToolsGpsAdminConfig.roleLinkCssStyles) || [],
		typeLinkCssStyles = (window.ToolsGpsAdminConfig && window.ToolsGpsAdminConfig.typeLinkCssStyles) || [],
		attributeLinkJsScripts = (window.ToolsGpsAdminConfig && window.ToolsGpsAdminConfig.attributeLinkJsScripts) || [],
		gpsScanSessid = (window.ToolsGpsAdminConfig && window.ToolsGpsAdminConfig.sessid) || '',
		gpsScanPublicOrigin = (window.ToolsGpsAdminConfig && window.ToolsGpsAdminConfig.publicOrigin) || '';

	(function initScanUrlDefault() {
		let input = document.getElementById('tools-gps-scan-url');
		if (input && !(input.value || '').trim()) {
			input.value = (gpsScanPublicOrigin || window.location.origin) + '/';
		}
	})();

	function gpsSiteOrigin() {
		return gpsScanPublicOrigin || window.location.origin;
	}

	function gpsResolveScanPath(path) {
		path = path || '/';
		if (!path.startsWith('/')) {
			path = '/' + path;
		}
		return gpsSiteOrigin() + path;
	}

	function gpsAppendScanUrl(url) {
		let input = document.getElementById('tools-gps-scan-url');
		if (!input || !url) {
			return;
		}
		let current = (input.value || '').trim();
		if (!current) {
			input.value = url;
			return;
		}
		let parts = current.split(/[\n\r,;]+/).map((p) => p.trim()).filter(Boolean);
		let needle = url.toLowerCase();
		let exists = parts.some((p) => p.toLowerCase() === needle);
		if (exists) {
			return;
		}
		input.value = current + '\n' + url;
	}

	document.getElementById('tools-gps-scan-presets')?.addEventListener('click', (event) => {
		let btn = event.target.closest('.tools-gps-scan__preset-btn');
		if (!btn) {
			return;
		}
		gpsAppendScanUrl(gpsResolveScanPath(btn.getAttribute('data-scan-path') || '/'));
	});

	function gpsCollectExistingJsParts() {
		let parts = [];
		document.querySelectorAll('[data-container="link-js"] input[name*="[STRING_PUBLIC_PART]"]').forEach((el) => {
			let v = (el.value || '').trim();
			if (v) {
				parts.push(v);
			}
		});
		return parts;
	}

	function gpsIsJsPartAlreadyInForm(publicPart) {
		let needle = (publicPart || '').toLowerCase();
		if (!needle) {
			return false;
		}
		let found = false;
		document.querySelectorAll('[data-container="link-js"] input[name*="[STRING_PUBLIC_PART]"]').forEach((el) => {
			let v = (el.value || '').trim().toLowerCase();
			if (v && (v === needle || v.indexOf(needle) !== -1 || needle.indexOf(v) !== -1)) {
				found = true;
			}
		});
		return found;
	}

	function gpsFillOrAddJsRule(publicPart, attribute) {
		publicPart = (publicPart || '').trim();
		attribute = attribute === 'async' ? 'async' : 'defer';
		if (!publicPart || gpsIsJsPartAlreadyInForm(publicPart)) {
			return false;
		}

		let rows = document.querySelectorAll('[data-container="link-js"]');
		let emptyRow = null;
		rows.forEach((row) => {
			let input = row.querySelector('input[name*="[STRING_PUBLIC_PART]"]');
			if (input && !(input.value || '').trim() && !emptyRow) {
				emptyRow = row;
			}
		});

		if (emptyRow) {
			let input = emptyRow.querySelector('input[name*="[STRING_PUBLIC_PART]"]');
			let select = emptyRow.querySelector('select[name*="[ATTRIBUTE]"]');
			let checkbox = emptyRow.querySelector('input[type="checkbox"][name*="[ACTIVE]"]');
			if (input) {
				input.value = publicPart;
			}
			if (select) {
				select.value = attribute;
			}
			if (checkbox) {
				checkbox.checked = true;
			}
			return true;
		}

		let addBtn = document.querySelector('[data-container-button="link-js"]');
		if (addBtn) {
			addBtn.click();
			rows = document.querySelectorAll('[data-container="link-js"]');
			let last = rows[rows.length - 1];
			if (last) {
				let input = last.querySelector('input[name*="[STRING_PUBLIC_PART]"]');
				let select = last.querySelector('select[name*="[ATTRIBUTE]"]');
				let checkbox = last.querySelector('input[type="checkbox"][name*="[ACTIVE]"]');
				if (input) {
					input.value = publicPart;
				}
				if (select) {
					select.value = attribute;
				}
				if (checkbox) {
					checkbox.checked = true;
				}
				return true;
			}
		}
		return false;
	}

	function gpsEscapeHtml(str) {
		return String(str)
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;');
	}

	function gpsRenderScanResults(data) {
		let statsEl = document.getElementById('tools-gps-scan-stats');
		let listEl = document.getElementById('tools-gps-scan-list');
		let errorEl = document.getElementById('tools-gps-scan-error');
		let warnEl = document.getElementById('tools-gps-scan-warn');
		if (!statsEl || !listEl || !errorEl) {
			return;
		}

		errorEl.hidden = true;
		errorEl.textContent = '';
		if (warnEl) {
			if (data.error) {
				warnEl.hidden = false;
				warnEl.textContent = data.error;
			} else {
				warnEl.hidden = true;
				warnEl.textContent = '';
			}
		}

		let s = data.stats || {};
		let scannedN = (data.scannedUrls && data.scannedUrls.length) ? data.scannedUrls.length : 0;
		statsEl.hidden = false;
		statsEl.innerHTML =
			'Страниц: <strong>' + scannedN + '</strong>' +
			' · найдено: <strong>' + (s.found || 0) + '</strong>' +
			' · в списке: <strong>' + (s.shown || 0) + '</strong>' +
			' · скрыто ядро: <strong>' + (s.hiddenCore || 0) + '</strong>' +
			' · скрыто аналитика: <strong>' + (s.hiddenAnalytics || 0) + '</strong>' +
			' · уже async/defer: <strong>' + (s.hiddenNonBlocking || 0) + '</strong>' +
			' · пресеты: <strong>' + (s.presetMatched || 0) + '</strong>' +
			' · уже в правилах: <strong>' + (s.alreadyInRules || 0) + '</strong>';

		listEl.innerHTML = '';
		let scripts = data.scripts || [];
		if (!scripts.length) {
			listEl.innerHTML = '<div class="tools-gps-scan__empty">После фильтров подходящих скриптов нет.</div>';
			return;
		}

		scripts.forEach((item) => {
			let row = document.createElement('div');
			row.className = 'tools-gps-scan__item';
			if (item.preset) {
				row.classList.add('tools-gps-scan__item--known');
				row.style.setProperty('--gps-preset-color', item.preset.color || '#0ea5e9');
			}
			if (item.alreadyInRules) {
				row.classList.add('tools-gps-scan__item--added');
			}

			let badge = '';
			if (item.preset) {
				badge = '<span class="tools-gps-scan__badge">' + gpsEscapeHtml(item.preset.label) + '</span>';
			}

			let status = item.alreadyInRules
				? '<span class="tools-gps-scan__status">уже в правилах</span>'
				: '';

			let btnLabel = item.preset
				? 'Добавить (' + gpsEscapeHtml(item.attribute || 'defer') + ')'
				: 'Добавить';
			let btnDisabled = item.alreadyInRules ? ' disabled' : '';

			row.innerHTML =
				'<div class="tools-gps-scan__item-main">' +
					badge +
					'<code class="tools-gps-scan__src" title="' + gpsEscapeHtml(item.src || '') + '">' + gpsEscapeHtml(item.publicPart || '') + '</code>' +
					status +
				'</div>' +
				'<button type="button" class="tools-gps-scan__add-btn adm-btn"' + btnDisabled +
					' data-public-part="' + gpsEscapeHtml(item.publicPart || '') + '"' +
					' data-attribute="' + gpsEscapeHtml(item.attribute || 'defer') + '">' +
					btnLabel +
				'</button>';

			listEl.appendChild(row);
		});
	}

	document.getElementById('tools-gps-scan-run')?.addEventListener('click', () => {
		let urlInput = document.getElementById('tools-gps-scan-url');
		let errorEl = document.getElementById('tools-gps-scan-error');
		let warnEl = document.getElementById('tools-gps-scan-warn');
		let btn = document.getElementById('tools-gps-scan-run');
		let pageUrl = (urlInput?.value || '').trim();
		if (!pageUrl) {
			if (errorEl) {
				errorEl.hidden = false;
				errorEl.textContent = 'Укажите URL страницы.';
			}
			if (warnEl) {
				warnEl.hidden = true;
			}
			return;
		}

		btn.disabled = true;
		btn.value = 'Сканирование…';

		let body = new FormData();
		body.append('action', 'gps_scan_scripts');
		body.append('sessid', gpsScanSessid);
		body.append('page_url', pageUrl);
		gpsCollectExistingJsParts().forEach((part) => {
			body.append('existing[]', part);
		});

		fetch(window.location.href, {
			method: 'POST',
			body: body,
			credentials: 'same-origin',
		})
			.then((r) => r.json())
			.then((data) => {
				if (!data || !data.ok) {
					if (errorEl) {
						errorEl.hidden = false;
						errorEl.textContent = (data && data.error) ? data.error : 'Ошибка сканирования.';
					}
					if (warnEl) {
						warnEl.hidden = true;
					}
					document.getElementById('tools-gps-scan-stats').hidden = true;
					document.getElementById('tools-gps-scan-list').innerHTML = '';
					return;
				}

				gpsRenderScanResults(data);

				(data.scripts || []).forEach((item) => {
					if (item.autoAdd) {
						gpsFillOrAddJsRule(item.publicPart, item.attribute);
					}
				});

				gpsRenderScanResults({
					ok: true,
					error: data.error,
					stats: data.stats,
					scannedUrls: data.scannedUrls,
					scripts: (data.scripts || []).map((item) => {
						let copy = Object.assign({}, item);
						if (gpsIsJsPartAlreadyInForm(copy.publicPart)) {
							copy.alreadyInRules = true;
							copy.autoAdd = false;
						}
						return copy;
					}),
				});
			})
			.catch(() => {
				if (errorEl) {
					errorEl.hidden = false;
					errorEl.textContent = 'Сбой запроса к админке.';
				}
			})
			.finally(() => {
				btn.disabled = false;
				btn.value = 'Сканировать';
			});
	});

	document.getElementById('tools-gps-scan-list')?.addEventListener('click', (event) => {
		let btn = event.target.closest('.tools-gps-scan__add-btn');
		if (!btn || btn.disabled) {
			return;
		}
		let publicPart = btn.getAttribute('data-public-part') || '';
		let attribute = btn.getAttribute('data-attribute') || 'defer';
		if (gpsFillOrAddJsRule(publicPart, attribute)) {
			btn.disabled = true;
			btn.textContent = 'Добавлено';
			let item = btn.closest('.tools-gps-scan__item');
			if (item) {
				item.classList.add('tools-gps-scan__item--added');
				let main = item.querySelector('.tools-gps-scan__item-main');
				if (main && !main.querySelector('.tools-gps-scan__status')) {
					main.insertAdjacentHTML('beforeend', '<span class="tools-gps-scan__status">уже в правилах</span>');
				}
			}
		}
	});

	(function initGpsPsiVariance() {
		const root = document.getElementById('tools-gps-psi');
		if (!root) {
			return;
		}

		let aborted = false;
		let running = false;
		let pauseTimer = null;

		const PSI_WEBDEV_REPORT = 'https://pagespeed.web.dev/report?url=';

		const el = {
			url: document.getElementById('tools-gps-psi-url'),
			webDev: document.getElementById('tools-gps-psi-webdev'),
			urlFromSite: document.getElementById('tools-gps-psi-url-from-site'),
			labelPrefix: document.getElementById('tools-gps-psi-label-prefix'),
			key: document.getElementById('tools-gps-psi-api-key'),
			keyStatus: document.getElementById('tools-gps-psi-key-status'),
			saveKey: document.getElementById('tools-gps-psi-save-key'),
			deleteKey: document.getElementById('tools-gps-psi-delete-key'),
			n: document.getElementById('tools-gps-psi-n'),
			retry: document.getElementById('tools-gps-psi-retry'),
			pause: document.getElementById('tools-gps-psi-pause'),
			mobile: document.getElementById('tools-gps-psi-mobile'),
			desktop: document.getElementById('tools-gps-psi-desktop'),
			start: document.getElementById('tools-gps-psi-start'),
			stop: document.getElementById('tools-gps-psi-stop'),
			progress: document.getElementById('tools-gps-psi-progress'),
			progressFill: document.getElementById('tools-gps-psi-progress-fill'),
			progressText: document.getElementById('tools-gps-psi-progress-text'),
			logPanel: document.getElementById('tools-gps-psi-log-panel'),
			timer: document.getElementById('tools-gps-psi-timer'),
			timerValue: document.getElementById('tools-gps-psi-timer-value'),
			log: document.getElementById('tools-gps-psi-log'),
			error: document.getElementById('tools-gps-psi-error'),
			runs: document.getElementById('tools-gps-psi-runs'),
			refresh: document.getElementById('tools-gps-psi-refresh'),
			deleteBtn: document.getElementById('tools-gps-psi-delete'),
			report: document.getElementById('tools-gps-psi-report'),
			chartsEmpty: document.getElementById('tools-gps-psi-charts-empty'),
			chartsBody: document.getElementById('tools-gps-psi-charts-body'),
		};

		let psiCharts = [];

		function psiPost(action, fields) {
			const body = new FormData();
			body.append('action', action);
			body.append('sessid', gpsScanSessid);
			Object.keys(fields || {}).forEach((key) => {
				const val = fields[key];
				if (Array.isArray(val)) {
					val.forEach((item) => body.append(key + '[]', item));
				} else if (val !== undefined && val !== null) {
					body.append(key, String(val));
				}
			});
			return fetch(window.location.href, {
				method: 'POST',
				body: body,
				credentials: 'same-origin',
			}).then((r) => r.json());
		}

		function showError(msg) {
			if (!el.error) return;
			el.error.hidden = !msg;
			el.error.textContent = msg || '';
		}

		function normalizePsiProbeUrl(raw) {
			let url = (raw || '').trim();
			if (!url) {
				return null;
			}
			if (!/^https?:\/\//i.test(url)) {
				url = 'https://' + url.replace(/^\/+/, '');
			}
			try {
				const parsed = new URL(url);
				if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
					return null;
				}
				if (!parsed.hostname) {
					return null;
				}
				return parsed.href;
			} catch (e) {
				return null;
			}
		}

		function syncPsiWebDevLink() {
			if (!el.webDev) {
				return;
			}
			const probeUrl = el.url ? normalizePsiProbeUrl(el.url.value) : null;
			if (probeUrl) {
				el.webDev.href = PSI_WEBDEV_REPORT + encodeURIComponent(probeUrl);
				el.webDev.target = '_blank';
				el.webDev.rel = 'noopener noreferrer';
				el.webDev.removeAttribute('aria-disabled');
				el.webDev.classList.remove('tools-gps-psi__webdev-link--disabled');
				el.webDev.title = 'Открыть отчёт PageSpeed Insights для URL прогона в новой вкладке';
				return;
			}
			el.webDev.removeAttribute('href');
			el.webDev.removeAttribute('target');
			el.webDev.removeAttribute('rel');
			el.webDev.setAttribute('aria-disabled', 'true');
			el.webDev.classList.add('tools-gps-psi__webdev-link--disabled');
			el.webDev.title = 'Укажите корректный URL в поле «URL прогона»';
		}

		let runTimerStartedAt = 0;
		let runTimerInterval = null;
		let runElapsedMs = 0;

		function formatElapsed(ms) {
			const totalSec = Math.max(0, Math.floor(ms / 1000));
			const h = Math.floor(totalSec / 3600);
			const m = Math.floor((totalSec % 3600) / 60);
			const s = totalSec % 60;
			const pad = (n) => (n < 10 ? '0' : '') + n;
			if (h > 0) {
				return h + ':' + pad(m) + ':' + pad(s);
			}
			return pad(m) + ':' + pad(s);
		}

		function updateRunTimerDisplay() {
			if (!runTimerStartedAt) return;
			runElapsedMs = Date.now() - runTimerStartedAt;
			if (el.timerValue) {
				el.timerValue.textContent = formatElapsed(runElapsedMs);
			}
		}

		function startRunTimer() {
			if (runTimerInterval) {
				clearInterval(runTimerInterval);
				runTimerInterval = null;
			}
			runTimerStartedAt = Date.now();
			runElapsedMs = 0;
			if (el.logPanel) el.logPanel.hidden = false;
			if (el.timerValue) el.timerValue.textContent = '00:00';
			runTimerInterval = setInterval(updateRunTimerDisplay, 1000);
		}

		function stopRunTimer() {
			if (runTimerInterval) {
				clearInterval(runTimerInterval);
				runTimerInterval = null;
			}
			if (runTimerStartedAt) {
				runElapsedMs = Date.now() - runTimerStartedAt;
			}
			const label = formatElapsed(runElapsedMs);
			if (el.timerValue) el.timerValue.textContent = label;
			return label;
		}

		function appendLog(line) {
			if (!el.log) return;
			if (el.logPanel) el.logPanel.hidden = false;
			el.log.textContent += (el.log.textContent ? '\n' : '') + line;
			el.log.scrollTop = el.log.scrollHeight;
		}

		function setProgress(done, total) {
			if (!el.progress) return;
			el.progress.hidden = false;
			const pct = total > 0 ? Math.round((done / total) * 100) : 0;
			if (el.progressFill) el.progressFill.style.width = pct + '%';
			if (el.progressText) el.progressText.textContent = done + ' / ' + total;
		}

		function setRunningUi(isRunning) {
			running = isRunning;
			if (el.start) el.start.disabled = isRunning;
			if (el.stop) el.stop.disabled = !isRunning;
			if (el.url) el.url.disabled = isRunning;
			if (el.urlFromSite) el.urlFromSite.disabled = isRunning;
			if (el.labelPrefix) el.labelPrefix.disabled = isRunning;
			if (el.n) el.n.disabled = isRunning;
			if (el.retry) el.retry.disabled = isRunning;
			if (el.pause) el.pause.disabled = isRunning;
			if (el.mobile) el.mobile.disabled = isRunning;
			if (el.desktop) el.desktop.disabled = isRunning;
		}

		let pauseResolve = null;

		function sleep(ms) {
			return new Promise((resolve) => {
				pauseResolve = resolve;
				pauseTimer = setTimeout(() => {
					pauseTimer = null;
					pauseResolve = null;
					resolve();
				}, ms);
			});
		}

		function clearPause() {
			if (pauseTimer) {
				clearTimeout(pauseTimer);
				pauseTimer = null;
			}
			if (pauseResolve) {
				const resolve = pauseResolve;
				pauseResolve = null;
				resolve();
			}
		}

		function fillRunsSelect(runs, selectId) {
			if (!el.runs) return;
			const list = Array.isArray(runs) ? runs : [];
			el.runs.innerHTML = '';
			if (!list.length) {
				el.runs.innerHTML = '<option value="">— нет сохранённых серий —</option>';
				if (el.deleteBtn) el.deleteBtn.disabled = true;
				return;
			}
			list.forEach((run) => {
				const opt = document.createElement('option');
				opt.value = run.id || '';
				opt.textContent = run.label || run.id || '';
				el.runs.appendChild(opt);
			});
			if (selectId) {
				el.runs.value = selectId;
			}
			if (el.deleteBtn) el.deleteBtn.disabled = !el.runs.value;
		}

		function showReportHtml(html) {
			if (!el.report) return;
			if (html) {
				el.report.innerHTML = html;
			} else {
				el.report.innerHTML = '<p class="tools-gps-psi-report__empty">Нет данных отчёта для этой серии.</p>';
			}
		}

		function destroyPsiCharts() {
			psiCharts.forEach((chart) => {
				try {
					chart.destroy();
				} catch (e) { /* ignore */ }
			});
			psiCharts = [];
		}

		function clearPsiCharts() {
			destroyPsiCharts();
			if (el.chartsEmpty) {
				el.chartsEmpty.hidden = false;
				el.chartsEmpty.textContent = 'Нет сохранённых серий для графиков.';
			}
			if (el.chartsBody) el.chartsBody.hidden = true;
			document.querySelectorAll('.tools-gps-psi-charts__item').forEach((item) => {
				item.classList.remove('tools-gps-psi-charts__item--empty');
			});
			document.querySelectorAll('.tools-gps-psi-charts__canvas').forEach((node) => {
				node.innerHTML = '';
			});
			document.querySelectorAll('.tools-gps-psi-charts__device').forEach((node) => {
				node.hidden = false;
			});
		}

		function formatPsiMetric(metric, value) {
			if (value === null || value === undefined || Number.isNaN(Number(value))) {
				return '—';
			}
			const num = Number(value);
			if (metric === 'CLS') {
				return num.toFixed(3);
			}
			if (num >= 1000) {
				return (num / 1000).toFixed(1).replace(/\.0$/, '') + ' s';
			}
			return Math.round(num) + ' ms';
		}

		function renderSeriesCompareChart(canvas, points, options) {
			if (!canvas || typeof ApexCharts === 'undefined' || !points.length) {
				return null;
			}
			const opts = options || {};
			const categories = points.map((p) => p.x);
			const minData = points.map((p) => p.min);
			const maxData = points.map((p) => p.max);
			const rangeData = points.map((p) => p.range);
			const medianData = points.map((p) => p.median);
			const chart = new ApexCharts(canvas, {
				chart: {
					type: 'line',
					height: opts.height || 220,
					toolbar: { show: false },
					fontFamily: 'inherit',
					zoom: { enabled: false },
				},
				series: [
					{ name: 'min', type: 'column', data: minData },
					{ name: 'max', type: 'column', data: maxData },
					{ name: 'размах', type: 'column', data: rangeData },
					{ name: 'Медиана', type: 'line', data: medianData },
				],
				colors: ['#93c5fd', '#60a5fa', '#cbd5e1', '#1d4ed8'],
				stroke: { width: [0, 0, 0, 3], curve: 'straight' },
				markers: { size: [0, 0, 0, 5], strokeWidth: 0 },
				plotOptions: {
					bar: {
						horizontal: false,
						columnWidth: points.length > 6 ? '70%' : '55%',
						borderRadius: 2,
					},
				},
				dataLabels: { enabled: false },
				xaxis: {
					categories: categories,
					labels: {
						rotate: points.length > 4 ? -35 : 0,
						rotateAlways: points.length > 4,
						hideOverlappingLabels: false,
						style: { fontSize: '10px', colors: '#64748b' },
						trim: true,
						maxHeight: 60,
					},
				},
				yaxis: {
					min: opts.yMin,
					max: opts.yMax,
					decimalsInFloat: opts.decimals,
					labels: {
						style: { fontSize: '11px', colors: '#64748b' },
						formatter: opts.yFormatter || function (v) { return v; },
					},
				},
				tooltip: {
					shared: true,
					intersect: false,
					custom: function (ctx) {
						const idx = ctx.dataPointIndex;
						const p = points[idx];
						if (!p) return '';
						const fmt = opts.tooltipFormatter || function (v) { return v; };
						return '<div class="tools-gps-psi-charts__tooltip">'
							+ '<div class="tools-gps-psi-charts__tooltip-title">' + (p.fullLabel || p.x) + '</div>'
							+ '<div>min: <b>' + fmt(p.min) + '</b></div>'
							+ '<div>median: <b>' + fmt(p.median) + '</b></div>'
							+ '<div>max: <b>' + fmt(p.max) + '</b></div>'
							+ '<div>размах: <b>' + fmt(p.range) + '</b></div>'
							+ '</div>';
					},
				},
				legend: {
					position: 'top',
					horizontalAlign: 'left',
					fontSize: '12px',
					markers: { width: 10, height: 10 },
				},
				grid: { borderColor: '#e2e8f0', strokeDashArray: 3 },
			});
			chart.render();
			return chart;
		}

		function collectStrategyPoints(seriesList, strategy, metricKey) {
			const points = [];
			(seriesList || []).forEach((item) => {
				const block = item && item.byStrategy ? item.byStrategy[strategy] : null;
				if (!block) return;
				const stats = metricKey === 'score' ? block.score : block[metricKey];
				if (!stats || stats.median === null || stats.median === undefined) return;
				const min = Number(stats.min);
				const median = Number(stats.median);
				const max = Number(stats.max);
				if (Number.isNaN(median)) return;
				const safeMin = Number.isNaN(min) ? median : min;
				const safeMax = Number.isNaN(max) ? median : max;
				points.push({
					x: item.shortLabel || item.label || item.id,
					fullLabel: item.label || item.shortLabel || item.id,
					min: safeMin,
					median: median,
					max: safeMax,
					range: Math.max(0, safeMax - safeMin),
				});
			});
			return points;
		}

		function showPsiCharts(seriesList) {
			destroyPsiCharts();
			if (typeof ApexCharts === 'undefined') {
				clearPsiCharts();
				if (el.chartsEmpty) {
					el.chartsEmpty.hidden = false;
					el.chartsEmpty.textContent = 'Библиотека ApexCharts не загружена.';
				}
				return;
			}
			const list = Array.isArray(seriesList) ? seriesList : [];
			if (!list.length) {
				clearPsiCharts();
				return;
			}

			if (el.chartsEmpty) el.chartsEmpty.hidden = true;
			if (el.chartsBody) el.chartsBody.hidden = false;

			['mobile', 'desktop'].forEach((strategy) => {
				const scorePoints = collectStrategyPoints(list, strategy, 'score');
				const scoreCanvas = document.getElementById('tools-gps-psi-chart-score-' + strategy);
				const scoreItem = scoreCanvas ? scoreCanvas.closest('.tools-gps-psi-charts__item') : null;
				const deviceWrap = document.querySelector('.tools-gps-psi-charts__device[data-strategy="' + strategy + '"]');

				if (!scorePoints.length) {
					if (scoreItem) scoreItem.classList.add('tools-gps-psi-charts__item--empty');
				} else {
					if (scoreItem) scoreItem.classList.remove('tools-gps-psi-charts__item--empty');
					const chart = renderSeriesCompareChart(scoreCanvas, scorePoints, {
						height: 240,
						yMin: 0,
						yMax: 100,
						decimals: 0,
						yFormatter: function (v) { return Math.round(v); },
						tooltipFormatter: function (v) { return Math.round(v); },
					});
					if (chart) psiCharts.push(chart);
				}

				let metricsVisible = 0;
				['FCP', 'LCP', 'TBT', 'CLS'].forEach((metric) => {
					const points = collectStrategyPoints(list, strategy, metric);
					const canvas = document.getElementById(
						'tools-gps-psi-chart-' + metric.toLowerCase() + '-' + strategy
					);
					const item = canvas ? canvas.closest('.tools-gps-psi-charts__item') : null;
					if (!points.length) {
						if (item) item.classList.add('tools-gps-psi-charts__item--empty');
						return;
					}
					if (item) item.classList.remove('tools-gps-psi-charts__item--empty');
					metricsVisible++;
					const chart = renderSeriesCompareChart(canvas, points, {
						height: 200,
						yMin: 0,
						decimals: metric === 'CLS' ? 3 : 0,
						yFormatter: function (v) {
							return metric === 'CLS' ? Number(v).toFixed(3) : Math.round(v);
						},
						tooltipFormatter: function (v) {
							return formatPsiMetric(metric, v);
						},
					});
					if (chart) psiCharts.push(chart);
				});

				if (deviceWrap) {
					deviceWrap.hidden = metricsVisible === 0;
				}
			});

			if (!psiCharts.length) {
				clearPsiCharts();
			}
		}

		function loadCharts() {
			return psiPost('gps_psi_chart_data', {}).then((data) => {
				if (!data || !data.ok) {
					clearPsiCharts();
					if (el.chartsEmpty) {
						el.chartsEmpty.hidden = false;
						el.chartsEmpty.textContent = (data && data.error) || 'Не удалось загрузить данные графиков.';
					}
					return;
				}
				showPsiCharts(data.series || []);
			}).catch(() => {
				clearPsiCharts();
				if (el.chartsEmpty) {
					el.chartsEmpty.hidden = false;
					el.chartsEmpty.textContent = 'Сбой загрузки данных графиков.';
				}
			});
		}

		function loadRuns(selectId) {
			return psiPost('gps_psi_list_runs', {}).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось загрузить список серий.');
					return;
				}
				fillRunsSelect(data.runs || [], selectId || '');
				const tasks = [loadCharts()];
				if (selectId) {
					tasks.push(loadRun(selectId));
				}
				return Promise.all(tasks);
			});
		}

		function loadRun(runId) {
			if (!runId) {
				showReportHtml('');
				if (el.deleteBtn) el.deleteBtn.disabled = true;
				return Promise.resolve();
			}
			if (el.deleteBtn) el.deleteBtn.disabled = false;
			return psiPost('gps_psi_get_run', { run_id: runId }).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось загрузить серию.');
					return;
				}
				showError('');
				showReportHtml(data.html || '');
			});
		}

		el.urlFromSite?.addEventListener('click', () => {
			psiPost('gps_psi_probe_url', {}).then((data) => {
				if (!data || !data.ok || !data.url) {
					showError((data && data.error) || 'Не удалось получить домен сайта.');
					return;
				}
				showError('');
				if (el.url) {
					el.url.value = data.url;
					syncPsiWebDevLink();
				}
			}).catch(() => {
				showError('Сбой запроса домена сайта.');
			});
		});

		el.url?.addEventListener('input', syncPsiWebDevLink);
		el.url?.addEventListener('change', syncPsiWebDevLink);
		syncPsiWebDevLink();

		function applyKeyUi(hasKey) {
			if (el.keyStatus) {
				el.keyStatus.hidden = !hasKey;
				el.keyStatus.textContent = hasKey ? 'ключ есть' : '';
			}
			if (el.deleteKey) {
				el.deleteKey.disabled = !hasKey;
			}
			if (el.key) {
				el.key.placeholder = hasKey
					? '•••••••• (ключ сохранён — введите новый, чтобы заменить)'
					: 'Вставьте ключ Google PageSpeed Insights API';
			}
		}

		el.saveKey?.addEventListener('click', () => {
			const key = (el.key?.value || '').trim();
			psiPost('gps_psi_save_key', { api_key: key }).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось сохранить ключ.');
					return;
				}
				showError('');
				if (el.key) el.key.value = '';
				applyKeyUi(!!data.hasKey);
			});
		});

		el.retry?.addEventListener('change', () => {
			let val = parseInt(el.retry.value, 10);
			if (Number.isNaN(val)) {
				val = 0;
			}
			val = Math.max(0, Math.min(5, val));
			el.retry.value = String(val);
			psiPost('gps_psi_save_retry', {retry_count: val}).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось сохранить число повторов.');
					return;
				}
				showError('');
				if (el.retry) {
					el.retry.value = String(data.retryCount);
				}
			}).catch(() => {
				showError('Сбой сохранения числа повторов.');
			});
		});

		el.pause?.addEventListener('change', () => {
			let val = parseInt(el.pause.value, 10);
			if (Number.isNaN(val)) {
				val = 45;
			}
			val = Math.max(0, Math.min(300, val));
			el.pause.value = String(val);
			psiPost('gps_psi_save_pause', {pause_sec: val}).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось сохранить паузу.');
					return;
				}
				showError('');
				if (el.pause) {
					el.pause.value = String(data.pauseSec);
				}
			}).catch(() => {
				showError('Сбой сохранения паузы.');
			});
		});

		el.deleteKey?.addEventListener('click', () => {
			if (!window.confirm('Удалить сохранённый ключ API PSI?')) return;
			psiPost('gps_psi_delete_key', {}).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось удалить ключ.');
					return;
				}
				showError('');
				if (el.key) el.key.value = '';
				applyKeyUi(false);
			});
		});

		el.refresh?.addEventListener('click', () => {
			loadRuns(el.runs?.value || '');
		});

		el.runs?.addEventListener('change', () => {
			loadRun(el.runs.value || '');
		});

		el.deleteBtn?.addEventListener('click', () => {
			const runId = el.runs?.value || '';
			if (!runId) return;
			if (!window.confirm('Удалить выбранную серию с диска?')) return;
			psiPost('gps_psi_delete_run', { run_id: runId }).then((data) => {
				if (!data || !data.ok) {
					showError((data && data.error) || 'Не удалось удалить серию.');
					return;
				}
				showError('');
				fillRunsSelect(data.runs || [], '');
				showReportHtml('');
				loadCharts();
			});
		});

		el.stop?.addEventListener('click', () => {
			aborted = true;
			clearPause();
			appendLog('Стоп: после текущего прогона серия будет завершена…');
		});

		el.start?.addEventListener('click', async () => {
			if (running) return;
			showError('');

			const strategies = [];
			if (el.mobile?.checked) strategies.push('mobile');
			if (el.desktop?.checked) strategies.push('desktop');
			if (!strategies.length) {
				showError('Выберите хотя бы одно устройство.');
				return;
			}

			const probeUrl = (el.url?.value || '').trim();
			if (!probeUrl) {
				showError('Укажите URL для прогона.');
				return;
			}

			aborted = false;
			setRunningUi(true);
			setProgress(0, 1);

			// Фиксируем повторы и паузу до старта (поля сохраняются и по change)
			if (el.retry) {
				try {
					await psiPost('gps_psi_save_retry', {retry_count: parseInt(el.retry.value, 10) || 0});
				} catch (e) { /* старт продолжится с сохранённым значением */ }
			}
			if (el.pause) {
				let pauseVal = parseInt(el.pause.value, 10);
				if (Number.isNaN(pauseVal)) pauseVal = 45;
				pauseVal = Math.max(0, Math.min(300, pauseVal));
				el.pause.value = String(pauseVal);
				try {
					await psiPost('gps_psi_save_pause', {pause_sec: pauseVal});
				} catch (e) { /* старт продолжится с сохранённым значением */ }
			}

			let startData;
			try {
				startData = await psiPost('gps_psi_start', {
					url: probeUrl,
					n: el.n?.value || 5,
					strategies: strategies,
					label_prefix: (el.labelPrefix?.value || '').trim(),
				});
			} catch (e) {
				setRunningUi(false);
				showError('Сбой запроса старта серии.');
				return;
			}

			if (!startData || !startData.ok) {
				setRunningUi(false);
				showError((startData && startData.error) || 'Не удалось стартовать серию.');
				return;
			}

			const queue = startData.queue || [];
			const total = queue.length || startData.total || 0;
			const runId = startData.runId;
			const retryCount = Math.max(0, parseInt(startData.retryCount, 10) || 0);
			let pauseSec = parseInt(startData.pauseSec, 10);
			if (Number.isNaN(pauseSec)) {
				pauseSec = parseInt(el.pause?.value || '45', 10);
			}
			if (Number.isNaN(pauseSec)) pauseSec = 45;
			pauseSec = Math.max(0, Math.min(300, pauseSec));
			const pauseMs = pauseSec * 1000;
			const RETRY_PAUSE_MS = 10000;
			const attempts = {};
			if (el.log) el.log.textContent = '';
			startRunTimer();
			appendLog('Серия ' + runId + ' · ' + (startData.url || '') + ' · шагов: ' + total);
			if (retryCount > 0) {
				appendLog('Повторы при таймауте: до ' + retryCount + ' на шаг');
			}
			appendLog(pauseSec > 0 ? ('Пауза между шагами: ' + pauseSec + ' с') : 'Пауза между шагами: выключена');
			setProgress(0, total);

			let done = 0;
			let failed = false;
			let failMessage = '';

			for (let i = 0; i < queue.length; i++) {
				if (aborted) {
					break;
				}
				const step = queue[i];
				const stepKey = step.strategy + ':' + step.n;
				appendLog('… ' + step.strategy + ' #' + step.n);
				let one;
				try {
					one = await psiPost('gps_psi_run_one', {
						run_id: runId,
						strategy: step.strategy,
						n: step.n,
					});
				} catch (e) {
					if (retryCount > 0 && (attempts[stepKey] || 0) < retryCount && !aborted) {
						attempts[stepKey] = (attempts[stepKey] || 0) + 1;
						appendLog('↻ Сбой сети на ' + step.strategy + ' #' + step.n
							+ ', повтор ' + attempts[stepKey] + '/' + retryCount + '…');
						queue.splice(i + 1, 0, step);
						await sleep(RETRY_PAUSE_MS);
						continue;
					}
					failed = true;
					failMessage = 'Сбой сети на прогоне ' + step.strategy + ' #' + step.n;
					break;
				}
				if (!one || !one.ok) {
					const retryable = !one || !!one.retryable;
					if (retryable && retryCount > 0 && (attempts[stepKey] || 0) < retryCount && !aborted) {
						attempts[stepKey] = (attempts[stepKey] || 0) + 1;
						appendLog('↻ ' + ((one && one.error) || 'Ошибка прогона')
							+ ' — повтор ' + attempts[stepKey] + '/' + retryCount + '…');
						queue.splice(i + 1, 0, step);
						await sleep(RETRY_PAUSE_MS);
						continue;
					}
					failed = true;
					failMessage = (one && one.error) || ('Ошибка прогона ' + step.strategy + ' #' + step.n);
					appendLog('✗ ' + failMessage);
					break;
				}
				done += 1;
				const score = one.metrics && one.metrics.score != null ? one.metrics.score : '—';
				appendLog('✓ ' + step.strategy + ' #' + step.n + ' → ' + score);
				setProgress(done, total);

				const isLast = i === queue.length - 1;
				if (!isLast && !aborted && pauseSec > 0) {
					appendLog('пауза ' + pauseSec + ' с…');
					await sleep(pauseMs);
				}
			}

			clearPause();
			const elapsed = stopRunTimer();
			const finalStatus = failed ? 'error' : (aborted ? 'stopped' : 'done');
			let fin;
			try {
				fin = await psiPost('gps_psi_finalize', {
					run_id: runId,
					status: finalStatus,
				});
			} catch (e) {
				setRunningUi(false);
				appendLog('Finalize не удался · ' + elapsed);
				showError('Прогоны частично выполнены, но finalize не удался.');
				return;
			}

			setRunningUi(false);
			if (!fin || !fin.ok) {
				appendLog('Ошибка завершения · ' + elapsed);
				showError((fin && fin.error) || failMessage || 'Ошибка завершения серии.');
			} else {
				appendLog('Готово · статус: ' + finalStatus + ' · ' + elapsed);
				if (failMessage) {
					showError(failMessage);
				}
				showReportHtml(fin.html || '');
			}
			await loadRuns(runId);
		});

		loadRuns();
	})();

	document.addEventListener('click', (event) => {
		if (event.target.classList.contains('tools-gps-filed__add')) {
			randomNumber = Math.random();
			dataContainer = event.target.dataset.containerButton;
			listFileds = document.querySelectorAll('[data-container=' + dataContainer + ']');
			lastElementContainer = listFileds[listFileds.length - 1];
			idNextElement = Number(lastElementContainer.dataset.id) + 1;
			keyNextElement = Number(lastElementContainer.dataset.key) + 1;
			if (dataContainer == 'link-css') {
				templateField =
					`<tr class="tools-gps-filed" data-container="` + dataContainer + `" data-id="` + idNextElement + `" data-key="` + keyNextElement + `">
						<td class="tools-gps-filed__number">` + (listFileds.length + 1) + `.</td>
						<td class="tools-gps-filed__active">
							<input type="checkbox" name="STRING_PUBLIC_PART[` + keyNextElement + `][ACTIVE]" value="Y" size="60" id="designed_checkbox_` + randomNumber + `" class="adm-designed-checkbox">
							<label class="adm-designed-checkbox-label" for="designed_checkbox_` + randomNumber + `" title=""></label>
						</td>
						<td class="tools-gps-filed__value">
							<input type="hidden" name="STRING_PUBLIC_PART[` + keyNextElement + `][ID]" value="` + idNextElement + `" size="60">
						</td>
						<td class="tools-gps-filed__text">
							href=
						</td>
						<td class="tools-gps-filed__value">
							<input type="text" name="STRING_PUBLIC_PART[` + keyNextElement + `][STRING_PUBLIC_PART]" value="" size="60">
						</td>
						<td class="tools-gps-filed__text">
							rel=
						</td>
						<td class="tools-gps-filed__value">
							<select  name="STRING_PUBLIC_PART[` + keyNextElement + `][ROLE]">`;

				roleLinkCssStyles.forEach((valueRole, keyRole, array) => {
					templateField += `<option value="${valueRole}">${valueRole}</option>`
				});

				templateField +=
					`</select>
						</td>
						<td class="tools-gps-filed__text">
							as=
						</td>
						<td class="tools-gps-filed__value">
							<select  name="STRING_PUBLIC_PART[` + keyNextElement + `][TYPE]">`;

				typeLinkCssStyles.forEach((valueType, keyType, array) => {
					templateField += `<option value="${valueType}">${valueType}</option>`
				});

				templateField +=
					`</select>
						</td>
						<td class="tools-gps-filed__delete">
							<input type="button" class="tools-gps-filed__delete-field adm-btn-delete" value="x">
						</td>
					</tr>`;
			} else if (dataContainer == 'link-js') {
				templateField =
					`<tr class="tools-gps-filed" data-container="` + dataContainer + `" data-id="` + idNextElement + `" data-key="` + keyNextElement + `">
						<td class="tools-gps-filed__number">` + (listFileds.length + 1) + `.</td>
						<td class="tools-gps-filed__active">
							<input type="checkbox" name="CONNECTED_JS_SCRIPT[` + keyNextElement + `][ACTIVE]" value="Y" size="60" id="designed_checkbox_` + randomNumber + `" class="adm-designed-checkbox">
							<label class="adm-designed-checkbox-label" for="designed_checkbox_` + randomNumber + `" title=""></label>
						</td>
						<td class="tools-gps-filed__value">
							<input type="hidden" name="CONNECTED_JS_SCRIPT[` + keyNextElement + `][ID]" value="` + idNextElement + `" size="60">
						</td>
						<td class="tools-gps-filed__value">
							<select  name="CONNECTED_JS_SCRIPT[` + keyNextElement + `][ATTRIBUTE]">`;

				attributeLinkJsScripts.forEach((valueAttribute) => {
					templateField += `<option value="${valueAttribute}">${valueAttribute}</option>`
				});

				templateField += `</select>
						</td>
						<td class="tools-gps-filed__text">
							src=
						</td>
						<td class="tools-gps-filed__value tools-gps-filed__value--src">
							<input type="text" name="CONNECTED_JS_SCRIPT[` + keyNextElement + `][STRING_PUBLIC_PART]" value="" size="40">
						</td>
						<td class="tools-gps-filed__delete">
							<input type="button" class="tools-gps-filed__delete-field adm-btn-delete" value="x">
						</td>
					</tr>`;
			}
			lastElementContainer.insertAdjacentHTML('afterend', templateField);
		}

		if (event.target.classList.contains('tools-gps-filed__delete-field')) {
			event.target.closest('.tools-gps-filed').remove();
		}
	})

	;(function initNotesBoard() {
		let root = document.getElementById('tools-gps-notes');
		if (!root) {
			return;
		}

		let board = document.getElementById('tools-gps-notes-board');
		let emptyEl = document.getElementById('tools-gps-notes-empty');
		let errorEl = document.getElementById('tools-gps-notes-error');
		let modal = document.getElementById('tools-gps-notes-modal');
		let titleInput = document.getElementById('tools-gps-notes-title');
		let sourceBadge = document.getElementById('tools-gps-notes-source-badge');
		let modalError = document.getElementById('tools-gps-notes-modal-error');
		let editorMount = document.getElementById('tools-gps-notes-editor');
		let btnAdd = document.getElementById('tools-gps-notes-add');
		let btnSave = document.getElementById('tools-gps-notes-save');
		let btnMove = document.getElementById('tools-gps-notes-move');
		let btnDelete = document.getElementById('tools-gps-notes-delete');
		let editor = null;
		let currentId = '';
		let currentSource = '';
		let busy = false;

		function notesPost(action, fields) {
			let body = new FormData();
			body.append('action', action);
			body.append('sessid', gpsScanSessid);
			Object.keys(fields || {}).forEach((key) => {
				let val = fields[key];
				if (val !== undefined && val !== null) {
					body.append(key, String(val));
				}
			});
			return fetch(window.location.href, {
				method: 'POST',
				body: body,
				credentials: 'same-origin',
			}).then((r) => r.json());
		}

		function showNotesError(msg) {
			if (!errorEl) {
				return;
			}
			errorEl.hidden = !msg;
			errorEl.textContent = msg || '';
		}

		function showModalError(msg) {
			if (!modalError) {
				return;
			}
			modalError.hidden = !msg;
			modalError.textContent = msg || '';
		}

		function sourceLabel(source) {
			return source === 'module' ? 'модуль' : 'upload';
		}

		function destroyEditor() {
			if (editor && typeof editor.destroy === 'function') {
				editor.destroy();
			}
			editor = null;
			if (editorMount) {
				editorMount.innerHTML = '';
			}
		}

		function createEditor(markdown) {
			destroyEditor();
			if (!editorMount || !window.toastui || !toastui.Editor) {
				showModalError('Редактор Toast UI не загружен.');
				return;
			}
			editor = new toastui.Editor({
				el: editorMount,
				height: '420px',
				initialEditType: 'markdown',
				previewStyle: 'vertical',
				initialValue: markdown || '',
			});
		}

		function updateSourceUi(source) {
			currentSource = source || '';
			if (sourceBadge) {
				if (!currentSource) {
					sourceBadge.hidden = true;
					sourceBadge.textContent = '';
					sourceBadge.className = 'tools-gps-notes__badge';
				} else {
					sourceBadge.hidden = false;
					sourceBadge.textContent = sourceLabel(currentSource);
					sourceBadge.className = 'tools-gps-notes__badge tools-gps-notes__badge--' + (currentSource === 'module' ? 'module' : 'upload');
				}
			}
			if (btnMove) {
				btnMove.hidden = currentSource !== 'upload';
			}
			if (btnDelete) {
				btnDelete.hidden = !currentId;
			}
		}

		function closeModal() {
			if (!modal) {
				return;
			}
			modal.hidden = true;
			destroyEditor();
			currentId = '';
			currentSource = '';
			showModalError('');
			if (titleInput) {
				titleInput.value = '';
			}
			updateSourceUi('');
		}

		function openModal() {
			if (!modal) {
				return;
			}
			modal.hidden = false;
			showModalError('');
			if (titleInput) {
				titleInput.focus();
			}
		}

		function openNote(id) {
			if (!id || busy) {
				return;
			}
			busy = true;
			showNotesError('');
			showModalError('');
			notesPost('gps_notes_get', { id: id }).then((data) => {
				busy = false;
				if (!data || !data.ok || !data.note) {
					showNotesError((data && data.error) || 'Не удалось открыть заметку.');
					return;
				}
				currentId = data.note.id || id;
				if (titleInput) {
					titleInput.value = data.note.title || '';
				}
				updateSourceUi(data.note.source || '');
				openModal();
				createEditor(data.note.body || '');
			}).catch(() => {
				busy = false;
				showNotesError('Ошибка сети при открытии заметки.');
			});
		}

		function saveNote() {
			if (busy) {
				return;
			}
			let title = titleInput ? titleInput.value.trim() : '';
			if (!title) {
				showModalError('Укажите заголовок заметки.');
				return;
			}
			if (!editor) {
				showModalError('Редактор не готов.');
				return;
			}
			busy = true;
			showModalError('');
			notesPost('gps_notes_save', {
				id: currentId,
				title: title,
				body: editor.getMarkdown(),
			}).then((data) => {
				busy = false;
				if (!data || !data.ok || !data.note) {
					showModalError((data && data.error) || 'Не удалось сохранить заметку.');
					return;
				}
				currentId = data.note.id || currentId;
				if (titleInput && data.note.title) {
					titleInput.value = data.note.title;
				}
				updateSourceUi(data.note.source || currentSource);
				if (data.notes) {
					renderNotes(data.notes);
				} else {
					loadNotes();
				}
			}).catch(() => {
				busy = false;
				showModalError('Ошибка сети при сохранении.');
			});
		}

		function createNewNote() {
			if (busy) {
				return;
			}
			currentId = '';
			currentSource = '';
			if (titleInput) {
				titleInput.value = '';
			}
			updateSourceUi('');
			openModal();
			createEditor('');
		}

		function deleteNote() {
			if (busy || !currentId) {
				return;
			}
			if (!window.confirm('Удалить заметку «' + (titleInput && titleInput.value ? titleInput.value : currentId) + '»?')) {
				return;
			}
			busy = true;
			showModalError('');
			notesPost('gps_notes_delete', { id: currentId }).then((data) => {
				busy = false;
				if (!data || !data.ok) {
					showModalError((data && data.error) || 'Не удалось удалить заметку.');
					return;
				}
				if (data.notes) {
					renderNotes(data.notes);
				} else {
					loadNotes();
				}
				closeModal();
			}).catch(() => {
				busy = false;
				showModalError('Ошибка сети при удалении.');
			});
		}

		function moveNoteToModule() {
			if (busy || !currentId || currentSource !== 'upload') {
				return;
			}
			if (!window.confirm('Перенести заметку в папку модуля? Файл в upload будет удалён.')) {
				return;
			}
			busy = true;
			showModalError('');
			notesPost('gps_notes_move_to_module', { id: currentId }).then((data) => {
				busy = false;
				if (!data || !data.ok || !data.note) {
					showModalError((data && data.error) || 'Не удалось перенести заметку.');
					return;
				}
				currentId = data.note.id || currentId;
				updateSourceUi(data.note.source || 'module');
				if (data.notes) {
					renderNotes(data.notes);
				} else {
					loadNotes();
				}
			}).catch(() => {
				busy = false;
				showModalError('Ошибка сети при переносе.');
			});
		}

		function renderNotes(notes) {
			if (!board) {
				return;
			}
			board.innerHTML = '';
			let list = Array.isArray(notes) ? notes : [];
			if (emptyEl) {
				emptyEl.hidden = list.length > 0;
			}
			list.forEach((note) => {
				let card = document.createElement('button');
				card.type = 'button';
				card.className = 'tools-gps-notes__card';
				card.dataset.id = note.id || '';
				card.dataset.source = note.source || '';

				let badge = document.createElement('span');
				badge.className = 'tools-gps-notes__badge tools-gps-notes__badge--' + (note.source === 'module' ? 'module' : 'upload');
				badge.textContent = sourceLabel(note.source);

				let title = document.createElement('span');
				title.className = 'tools-gps-notes__card-title';
				title.textContent = note.title || note.id || '';

				let announce = document.createElement('span');
				announce.className = 'tools-gps-notes__card-announce';
				announce.textContent = note.announce || '';

				card.appendChild(badge);
				card.appendChild(title);
				card.appendChild(announce);
				board.appendChild(card);
			});
		}

		function loadNotes() {
			showNotesError('');
			return notesPost('gps_notes_list', {}).then((data) => {
				if (!data || !data.ok) {
					showNotesError((data && data.error) || 'Не удалось загрузить заметки.');
					renderNotes([]);
					return data;
				}
				renderNotes(data.notes || []);
				return data;
			}).catch(() => {
				showNotesError('Ошибка сети при загрузке заметок.');
				renderNotes([]);
			});
		}

		if (board) {
			board.addEventListener('click', function (event) {
				let card = event.target.closest('.tools-gps-notes__card');
				if (!card || !board.contains(card)) {
					return;
				}
				openNote(card.dataset.id || '');
			});
		}

		if (modal) {
			modal.addEventListener('click', function (event) {
				if (event.target && event.target.getAttribute('data-notes-close')) {
					closeModal();
				}
			});
		}

		if (btnAdd) {
			btnAdd.addEventListener('click', createNewNote);
		}

		if (btnSave) {
			btnSave.addEventListener('click', saveNote);
		}

		if (btnDelete) {
			btnDelete.addEventListener('click', deleteNote);
		}

		if (btnMove) {
			btnMove.addEventListener('click', moveNoteToModule);
		}

		if (titleInput) {
			titleInput.addEventListener('keydown', function (event) {
				if (event.key === 'Enter') {
					event.preventDefault();
				}
			});
		}

		document.addEventListener('keydown', function (event) {
			if (event.key === 'Escape' && modal && !modal.hidden) {
				closeModal();
			}
		});

		root._toolsGpsNotes = {
			reload: loadNotes,
			notesPost: notesPost,
			renderNotes: renderNotes,
			showError: showNotesError,
			openNote: openNote,
			createNewNote: createNewNote,
			closeModal: closeModal,
		};

		loadNotes();
	})();

	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', toolsGpsAdminInit);
	} else {
		toolsGpsAdminInit();
	}
})();
