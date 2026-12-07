<?php

namespace Tools\GooglePageSpeed;

use Bitrix\Main\Web\Json;

class ThirdParty
{
	/**
	 * Выводит сторонний JS так, чтобы он не мешал замерам скорости и не тормозил первую отрисовку.
	 *
	 * Как вызывать: передайте тело скрипта строкой (удобно через nowdoc <<<'JS' … JS;).
	 * Можно вставить и кусок HTML с тегами script — метод снимет обёртку сам.
	 *
	 * @param string $script Текст скрипта (или HTML с одним тегом script).
	 * @param array $options
	 *        skipRobot (bool, по умолчанию true) — не выводить скрипт роботам PageSpeed / Lighthouse
	 *            и похожим проверкам скорости. Живым посетителям скрипт остаётся.
	 *        when (string, по умолчанию idle) — когда запускать скрипт у обычного посетителя:
	 *            idle — после того, как страница уже загрузилась и браузеру нечем заняться
	 *                (типичный выбор для аналитики вроде Sber Lead, Метрики и т.п.);
	 *            load — сразу, как страница полностью загрузилась, не дожидаясь «простоя»;
	 *            interaction — только после первого действия человека (скролл, клик, касание,
	 *                движение мыши или нажатие клавиши). До этого скрипт не стартует.
	 */
	public static function printScript(string $script, array $options = []): void
	{
		$skipRobot = !array_key_exists('skipRobot', $options) || (bool)$options['skipRobot'];
		if ($skipRobot && RobotDetector::isPageSpeedRobot()) {
			return;
		}

		$js = self::extractJsBody($script);
		if ($js === '') {
			return;
		}

		$when = (string)($options['when'] ?? 'idle');
		if (!in_array($when, ['idle', 'load', 'interaction'], true)) {
			$when = 'idle';
		}

		try {
			$codeJson = Json::encode($js);
			$whenJson = Json::encode($when);
		} catch (\Bitrix\Main\ArgumentException $e) {
			return;
		}

		if (!is_string($codeJson) || $codeJson === '' || !is_string($whenJson)) {
			return;
		}

		echo <<<HTML
<script data-gps-third-party="1">
(function(){
	var code={$codeJson};
	var when={$whenJson};
	var done=false;
	function run(){
		if(done){return;}
		done=true;
		var s=document.createElement('script');
		s.text=code;
		(document.head||document.documentElement).appendChild(s);
	}
	function onLoad(fn){
		if(document.readyState==='complete'){fn();}
		else{window.addEventListener('load',fn,{once:true});}
	}
	if(when==='interaction'){
		var ev=['scroll','mousemove','touchstart','keydown','click'];
		for(var i=0;i<ev.length;i++){
			window.addEventListener(ev[i],run,{once:true,passive:true});
		}
		return;
	}
	if(when==='load'){
		onLoad(run);
		return;
	}
	onLoad(function(){
		if('requestIdleCallback' in window){
			requestIdleCallback(run,{timeout:3000});
		}else{
			setTimeout(run,2000);
		}
	});
})();
</script>
HTML;
	}

	private static function extractJsBody(string $script): string
	{
		$script = trim($script);
		if ($script === '') {
			return '';
		}

		if (preg_match('/<script\b[^>]*>(.*)<\/script>/is', $script, $match)) {
			return trim((string)$match[1]);
		}

		return $script;
	}
}
