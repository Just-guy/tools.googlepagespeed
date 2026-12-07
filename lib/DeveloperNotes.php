<?php

namespace Tools\GooglePageSpeed;

use Bitrix\Main\Application;
use Bitrix\Main\IO\Directory;
use Bitrix\Main\IO\File;
use Bitrix\Main\Web\Json;

/**
 * Заметки разработчика: notes/ в модуле + /upload/tools.googlepagespeed/notes/.
 * Формат: index.json + {id}.md. Дубли id между источниками запрещены.
 */
class DeveloperNotes
{
	public const SOURCE_MODULE = 'module';
	public const SOURCE_UPLOAD = 'upload';
	public const ANNOUNCE_LEN = 100;

	private const UPLOAD_RELATIVE = '/upload/tools.googlepagespeed/notes';
	private const INDEX_FILE = 'index.json';

	/**
	 * Объединённый список для доски: сначала модуль (порядок index), затем upload.
	 *
	 * @return list<array{id: string, title: string, announce: string, source: string}>
	 */
	public static function listNotes(): array
	{
		$list = [];
		$seen = [];

		foreach ([self::SOURCE_MODULE, self::SOURCE_UPLOAD] as $source) {
			foreach (self::readIndex($source) as $row) {
				$id = (string)($row['id'] ?? '');
				if ($id === '' || isset($seen[$id])) {
					continue;
				}
				$seen[$id] = true;
				$list[] = [
					'id' => $id,
					'title' => (string)($row['title'] ?? $id),
					'announce' => (string)($row['announce'] ?? ''),
					'source' => $source,
				];
			}
		}

		return $list;
	}

	/**
	 * @return array{id: string, title: string, announce: string, body: string, source: string}|null
	 */
	public static function getNote(string $id): ?array
	{
		$id = self::sanitizeId($id);
		if ($id === null) {
			return null;
		}

		$found = self::findSource($id);
		if ($found === null) {
			return null;
		}

		[$source, $row] = $found;
		$body = self::readBody($source, $id);
		if ($body === null) {
			return null;
		}

		return [
			'id' => $id,
			'title' => (string)($row['title'] ?? $id),
			'announce' => (string)($row['announce'] ?? self::makeAnnounce($body)),
			'body' => $body,
			'source' => $source,
		];
	}

	/**
	 * Сохранение. Новая заметка → upload. Существующая → в свой source.
	 * $id пустой — slug из title. Смена source через этот метод не делается.
	 *
	 * @return array{ok: bool, error: ?string, note: ?array}
	 */
	public static function saveNote(string $id, string $title, string $body): array
	{
		$title = trim($title);
		if ($title === '') {
			return self::fail('Укажите заголовок заметки.');
		}

		$id = trim($id);
		if ($id === '') {
			$id = self::allocateUniqueSlug($title);
			if ($id === '') {
				return self::fail('Не удалось получить id из заголовка.');
			}
			$existing = null;
			$source = self::SOURCE_UPLOAD;
		} else {
			$sanitized = self::sanitizeId($id);
			if ($sanitized === null) {
				return self::fail('Некорректный id заметки.');
			}
			$id = $sanitized;
			$existing = self::findSource($id);
			$source = $existing !== null ? $existing[0] : self::SOURCE_UPLOAD;
		}

		$announce = self::makeAnnounce($body);
		if (!self::ensureDir($source)) {
			return self::fail(self::dirError($source));
		}

		$bodyPath = self::bodyPath($source, $id);
		if (File::putFileContents($bodyPath, $body) === false) {
			return self::fail('Не удалось записать файл заметки.');
		}

		$index = self::readIndex($source);
		$updated = false;
		foreach ($index as $i => $row) {
			if ((string)($row['id'] ?? '') === $id) {
				$index[$i] = [
					'id' => $id,
					'title' => $title,
					'announce' => $announce,
				];
				$updated = true;
				break;
			}
		}
		if (!$updated) {
			$index[] = [
				'id' => $id,
				'title' => $title,
				'announce' => $announce,
			];
		}

		if (!self::writeIndex($source, $index)) {
			return self::fail('Не удалось обновить index.json.');
		}

		return [
			'ok' => true,
			'error' => null,
			'note' => [
				'id' => $id,
				'title' => $title,
				'announce' => $announce,
				'body' => $body,
				'source' => $source,
			],
		];
	}

	/**
	 * @return array{ok: bool, error: ?string}
	 */
	public static function deleteNote(string $id): array
	{
		$id = self::sanitizeId($id);
		if ($id === null) {
			return self::fail('Некорректный id заметки.');
		}

		$found = self::findSource($id);
		if ($found === null) {
			return self::fail('Заметка не найдена.');
		}

		[$source] = $found;
		$bodyPath = self::bodyPath($source, $id);
		if (is_file($bodyPath) && !File::deleteFile($bodyPath)) {
			return self::fail('Не удалось удалить файл заметки.');
		}

		$index = [];
		foreach (self::readIndex($source) as $row) {
			if ((string)($row['id'] ?? '') !== $id) {
				$index[] = $row;
			}
		}
		if (!self::writeIndex($source, $index)) {
			return self::fail('Не удалось обновить index.json.');
		}

		return ['ok' => true, 'error' => null];
	}

	/**
	 * Перенос одной заметки из upload в модуль. После успеха файл в upload удаляется.
	 *
	 * @return array{ok: bool, error: ?string, note: ?array}
	 */
	public static function moveToModule(string $id): array
	{
		$id = self::sanitizeId($id);
		if ($id === null) {
			return self::fail('Некорректный id заметки.');
		}

		$found = self::findSource($id);
		if ($found === null) {
			return self::fail('Заметка не найдена.');
		}

		[$source, $row] = $found;
		if ($source !== self::SOURCE_UPLOAD) {
			return self::fail('В модуль можно перенести только заметку из upload.');
		}

		if (self::indexHasId(self::SOURCE_MODULE, $id)) {
			return self::fail('Заметка с таким id уже есть в модуле.');
		}

		$body = self::readBody(self::SOURCE_UPLOAD, $id);
		if ($body === null) {
			return self::fail('Не удалось прочитать файл заметки.');
		}

		if (!self::ensureDir(self::SOURCE_MODULE)) {
			return self::fail(self::dirError(self::SOURCE_MODULE));
		}

		$moduleBody = self::bodyPath(self::SOURCE_MODULE, $id);
		if (File::putFileContents($moduleBody, $body) === false) {
			return self::fail('Не удалось записать файл в папку модуля.');
		}

		$title = (string)($row['title'] ?? $id);
		$announce = (string)($row['announce'] ?? self::makeAnnounce($body));
		$moduleIndex = self::readIndex(self::SOURCE_MODULE);
		$moduleIndex[] = [
			'id' => $id,
			'title' => $title,
			'announce' => $announce,
		];
		if (!self::writeIndex(self::SOURCE_MODULE, $moduleIndex)) {
			@File::deleteFile($moduleBody);
			return self::fail('Не удалось обновить index.json модуля.');
		}

		$uploadBody = self::bodyPath(self::SOURCE_UPLOAD, $id);
		if (is_file($uploadBody)) {
			File::deleteFile($uploadBody);
		}
		$uploadIndex = [];
		foreach (self::readIndex(self::SOURCE_UPLOAD) as $uploadRow) {
			if ((string)($uploadRow['id'] ?? '') !== $id) {
				$uploadIndex[] = $uploadRow;
			}
		}
		if (!self::writeIndex(self::SOURCE_UPLOAD, $uploadIndex)) {
			return self::fail('Заметка перенесена в модуль, но не удалось очистить index.json в upload.');
		}

		return [
			'ok' => true,
			'error' => null,
			'note' => [
				'id' => $id,
				'title' => $title,
				'announce' => $announce,
				'body' => $body,
				'source' => self::SOURCE_MODULE,
			],
		];
	}

	/**
	 * Латинский slug из заголовка (кириллица транслитерируется).
	 */
	public static function makeSlug(string $title): string
	{
		$title = trim($title);
		if ($title === '') {
			return 'note';
		}

		$slug = self::transliterate($title);
		$slug = strtolower($slug);
		$slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
		$slug = trim($slug, '-');
		if (function_exists('mb_substr')) {
			$slug = mb_substr($slug, 0, 80);
		} else {
			$slug = substr($slug, 0, 80);
		}
		$slug = trim($slug, '-');

		return $slug !== '' ? $slug : 'note';
	}

	/**
	 * Свободный slug: при занятом id добавляет -2, -3, …
	 */
	private static function allocateUniqueSlug(string $title): string
	{
		$base = self::makeSlug($title);
		$candidate = $base;
		$n = 2;
		while (self::indexHasId(self::SOURCE_MODULE, $candidate) || self::indexHasId(self::SOURCE_UPLOAD, $candidate)) {
			$suffix = '-' . $n;
			$maxBase = 80 - strlen($suffix);
			if ($maxBase < 1) {
				return '';
			}
			$trimmed = substr($base, 0, $maxBase);
			$trimmed = rtrim($trimmed, '-');
			$candidate = ($trimmed !== '' ? $trimmed : 'note') . $suffix;
			$n++;
			if ($n > 1000) {
				return '';
			}
		}
		return $candidate;
	}

	public static function makeAnnounce(string $body): string
	{
		$text = strip_tags($body);
		$text = preg_replace('/\s+/u', ' ', $text) ?? '';
		$text = trim($text);
		if ($text === '') {
			return '';
		}

		$len = function_exists('mb_strlen') ? mb_strlen($text) : strlen($text);
		if ($len <= self::ANNOUNCE_LEN) {
			return $text;
		}

		$cut = function_exists('mb_substr')
			? mb_substr($text, 0, self::ANNOUNCE_LEN)
			: substr($text, 0, self::ANNOUNCE_LEN);

		$spacePos = function_exists('mb_strrpos')
			? mb_strrpos($cut, ' ')
			: strrpos($cut, ' ');
		if ($spacePos !== false && $spacePos >= 60) {
			$cut = function_exists('mb_substr')
				? mb_substr($cut, 0, $spacePos)
				: substr($cut, 0, $spacePos);
		}

		return rtrim($cut, " \t.,;:—-");
	}

	public static function getModuleNotesDir(): string
	{
		return rtrim(str_replace('\\', '/', dirname(__DIR__) . '/notes'), '/');
	}

	public static function getUploadNotesDir(): string
	{
		$docRoot = rtrim((string)Application::getDocumentRoot(), '/');
		return $docRoot . self::UPLOAD_RELATIVE;
	}

	/**
	 * @return array{0: string, 1: array}|null [source, indexRow]
	 */
	private static function findSource(string $id): ?array
	{
		foreach ([self::SOURCE_MODULE, self::SOURCE_UPLOAD] as $source) {
			foreach (self::readIndex($source) as $row) {
				if ((string)($row['id'] ?? '') === $id) {
					return [$source, $row];
				}
			}
		}
		return null;
	}

	private static function indexHasId(string $source, string $id): bool
	{
		foreach (self::readIndex($source) as $row) {
			if ((string)($row['id'] ?? '') === $id) {
				return true;
			}
		}
		return false;
	}

	/**
	 * @return list<array{id?: string, title?: string, announce?: string}>
	 */
	private static function readIndex(string $source): array
	{
		$dir = self::dirFor($source);
		$path = $dir . '/' . self::INDEX_FILE;
		if (!is_file($path)) {
			return [];
		}

		$raw = File::getFileContents($path);
		if ($raw === false || $raw === '') {
			return [];
		}

		try {
			$data = Json::decode($raw);
		} catch (\Throwable $e) {
			return [];
		}

		if (!is_array($data)) {
			return [];
		}

		// допускаем и список, и {items:[…]}
		if (isset($data['items']) && is_array($data['items'])) {
			$data = $data['items'];
		}

		$list = [];
		foreach ($data as $row) {
			if (!is_array($row)) {
				continue;
			}
			$id = self::sanitizeId((string)($row['id'] ?? ''));
			if ($id === null) {
				continue;
			}
			$list[] = [
				'id' => $id,
				'title' => (string)($row['title'] ?? $id),
				'announce' => (string)($row['announce'] ?? ''),
			];
		}

		return $list;
	}

	/**
	 * @param list<array{id: string, title: string, announce: string}> $index
	 */
	private static function writeIndex(string $source, array $index): bool
	{
		$path = self::dirFor($source) . '/' . self::INDEX_FILE;
		try {
			$json = Json::encode(array_values($index));
		} catch (\Throwable $e) {
			return false;
		}
		return File::putFileContents($path, $json) !== false;
	}

	private static function readBody(string $source, string $id): ?string
	{
		$path = self::bodyPath($source, $id);
		if (!is_file($path)) {
			return null;
		}
		$raw = File::getFileContents($path);
		return $raw === false ? null : (string)$raw;
	}

	private static function bodyPath(string $source, string $id): string
	{
		return self::dirFor($source) . '/' . $id . '.md';
	}

	private static function dirFor(string $source): string
	{
		return $source === self::SOURCE_MODULE
			? self::getModuleNotesDir()
			: self::getUploadNotesDir();
	}

	private static function ensureDir(string $source): bool
	{
		$dir = self::dirFor($source);
		if (Directory::isDirectoryExists($dir)) {
			return true;
		}
		try {
			Directory::createDirectory($dir);
		} catch (\Throwable $e) {
			return false;
		}
		return Directory::isDirectoryExists($dir);
	}

	private static function dirError(string $source): string
	{
		return $source === self::SOURCE_MODULE
			? 'Не удалось создать или открыть папку notes в модуле.'
			: 'Не удалось создать или открыть папку notes в upload.';
	}

	private static function sanitizeId(string $id): ?string
	{
		$id = trim($id);
		if ($id === '' || strpos($id, '..') !== false || strpos($id, '/') !== false || strpos($id, '\\') !== false) {
			return null;
		}
		if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $id)) {
			return null;
		}
		if (strlen($id) > 80) {
			return null;
		}
		return $id;
	}

	private static function transliterate(string $text): string
	{
		$map = [
			'а' => 'a', 'б' => 'b', 'в' => 'v', 'г' => 'g', 'д' => 'd', 'е' => 'e', 'ё' => 'e',
			'ж' => 'zh', 'з' => 'z', 'и' => 'i', 'й' => 'y', 'к' => 'k', 'л' => 'l', 'м' => 'm',
			'н' => 'n', 'о' => 'o', 'п' => 'p', 'р' => 'r', 'с' => 's', 'т' => 't', 'у' => 'u',
			'ф' => 'f', 'х' => 'h', 'ц' => 'ts', 'ч' => 'ch', 'ш' => 'sh', 'щ' => 'sch', 'ъ' => '',
			'ы' => 'y', 'ь' => '', 'э' => 'e', 'ю' => 'yu', 'я' => 'ya',
			'А' => 'A', 'Б' => 'B', 'В' => 'V', 'Г' => 'G', 'Д' => 'D', 'Е' => 'E', 'Ё' => 'E',
			'Ж' => 'Zh', 'З' => 'Z', 'И' => 'I', 'Й' => 'Y', 'К' => 'K', 'Л' => 'L', 'М' => 'M',
			'Н' => 'N', 'О' => 'O', 'П' => 'P', 'Р' => 'R', 'С' => 'S', 'Т' => 'T', 'У' => 'U',
			'Ф' => 'F', 'Х' => 'H', 'Ц' => 'Ts', 'Ч' => 'Ch', 'Ш' => 'Sh', 'Щ' => 'Sch', 'Ъ' => '',
			'Ы' => 'Y', 'Ь' => '', 'Э' => 'E', 'Ю' => 'Yu', 'Я' => 'Ya',
		];
		return strtr($text, $map);
	}

	/**
	 * @return array{ok: bool, error: string, note?: null}
	 */
	private static function fail(string $error): array
	{
		return ['ok' => false, 'error' => $error, 'note' => null];
	}
}
