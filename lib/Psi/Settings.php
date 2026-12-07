<?php

namespace Tools\GooglePageSpeed\Psi;

use Bitrix\Main\Config\Option;

/**
 * Настройки PSI для модуля (ключ API, URL прогона, пауза/повторы — на инстанс модуля).
 */
class Settings
{
	private const MODULE_ID = 'tools.googlepagespeed';
	private const OPTION_API_KEY = 'psi_api_key';
	private const OPTION_PROBE_URL = 'psi_probe_url';
	private const OPTION_RETRY_COUNT = 'psi_retry_count';
	private const OPTION_PAUSE_SEC = 'psi_pause_sec';

	/** Максимум повторов одного прогона при таймауте/сетевой ошибке. */
	private const RETRY_COUNT_MAX = 5;

	/** Пауза между прогонами серии, с (по умолчанию 45). */
	private const PAUSE_SEC_DEFAULT = 45;

	/** Максимум паузы между прогонами, с. */
	private const PAUSE_SEC_MAX = 300;

	public static function getApiKey(): string
	{
		return trim((string)Option::get(self::MODULE_ID, self::OPTION_API_KEY, ''));
	}

	public static function setApiKey(string $key): void
	{
		Option::set(self::MODULE_ID, self::OPTION_API_KEY, trim($key));
	}

	public static function clearApiKey(): void
	{
		Option::set(self::MODULE_ID, self::OPTION_API_KEY, '');
	}

	public static function hasApiKey(): bool
	{
		return self::getApiKey() !== '';
	}

	public static function getProbeUrl(): string
	{
		return trim((string)Option::get(self::MODULE_ID, self::OPTION_PROBE_URL, ''));
	}

	public static function setProbeUrl(string $url): void
	{
		Option::set(self::MODULE_ID, self::OPTION_PROBE_URL, trim($url));
	}

	public static function clearProbeUrl(): void
	{
		Option::set(self::MODULE_ID, self::OPTION_PROBE_URL, '');
	}

	/**
	 * Сколько раз повторно гонять шаг серии при таймауте/сетевой ошибке (0 — выключено).
	 */
	public static function getRetryCount(): int
	{
		$count = (int)Option::get(self::MODULE_ID, self::OPTION_RETRY_COUNT, '0');

		return max(0, min(self::RETRY_COUNT_MAX, $count));
	}

	public static function setRetryCount(int $count): void
	{
		Option::set(
			self::MODULE_ID,
			self::OPTION_RETRY_COUNT,
			(string)max(0, min(self::RETRY_COUNT_MAX, $count))
		);
	}

	/**
	 * Пауза между прогонами серии в секундах (0 — без паузы).
	 */
	public static function getPauseSec(): int
	{
		$raw = Option::get(self::MODULE_ID, self::OPTION_PAUSE_SEC, (string)self::PAUSE_SEC_DEFAULT);
		if ($raw === '' || $raw === null) {
			return self::PAUSE_SEC_DEFAULT;
		}
		$sec = (int)$raw;

		return max(0, min(self::PAUSE_SEC_MAX, $sec));
	}

	public static function setPauseSec(int $sec): void
	{
		Option::set(
			self::MODULE_ID,
			self::OPTION_PAUSE_SEC,
			(string)max(0, min(self::PAUSE_SEC_MAX, $sec))
		);
	}
}
