<?php

namespace Tools\GooglePageSpeed;

use Bitrix\Main\HttpRequest;

/**
 * AJAX-действия вкладки «Заметки разработчика».
 */
class DeveloperNotesAjax
{
	/**
	 * @return array<string, mixed>
	 */
	public static function handle(HttpRequest $request): array
	{
		$action = (string)$request->getPost('action');

		switch ($action) {
			case 'gps_notes_list':
				return self::listNotes();
			case 'gps_notes_get':
				return self::getNote($request);
			case 'gps_notes_save':
				return self::saveNote($request);
			case 'gps_notes_delete':
				return self::deleteNote($request);
			case 'gps_notes_move_to_module':
				return self::moveToModule($request);
			default:
				return self::fail('Неизвестное действие заметок.');
		}
	}

	/**
	 * @return array<string, mixed>
	 */
	private static function listNotes(): array
	{
		return [
			'ok' => true,
			'error' => null,
			'notes' => DeveloperNotes::listNotes(),
		];
	}

	/**
	 * @return array<string, mixed>
	 */
	private static function getNote(HttpRequest $request): array
	{
		$id = trim((string)$request->getPost('id'));
		if ($id === '') {
			return self::fail('Не указан id заметки.');
		}

		$note = DeveloperNotes::getNote($id);
		if ($note === null) {
			return self::fail('Заметка не найдена.');
		}

		return [
			'ok' => true,
			'error' => null,
			'note' => $note,
		];
	}

	/**
	 * @return array<string, mixed>
	 */
	private static function saveNote(HttpRequest $request): array
	{
		$id = trim((string)$request->getPost('id'));
		$title = (string)$request->getPost('title');
		$body = (string)$request->getPost('body');

		$result = DeveloperNotes::saveNote($id, $title, $body);
		if (!$result['ok']) {
			return [
				'ok' => false,
				'error' => (string)($result['error'] ?? 'Не удалось сохранить заметку.'),
				'note' => null,
			];
		}

		return [
			'ok' => true,
			'error' => null,
			'note' => $result['note'],
			'notes' => DeveloperNotes::listNotes(),
		];
	}

	/**
	 * @return array<string, mixed>
	 */
	private static function deleteNote(HttpRequest $request): array
	{
		$id = trim((string)$request->getPost('id'));
		if ($id === '') {
			return self::fail('Не указан id заметки.');
		}

		$result = DeveloperNotes::deleteNote($id);
		if (!$result['ok']) {
			return [
				'ok' => false,
				'error' => (string)($result['error'] ?? 'Не удалось удалить заметку.'),
			];
		}

		return [
			'ok' => true,
			'error' => null,
			'id' => $id,
			'notes' => DeveloperNotes::listNotes(),
		];
	}

	/**
	 * @return array<string, mixed>
	 */
	private static function moveToModule(HttpRequest $request): array
	{
		$id = trim((string)$request->getPost('id'));
		if ($id === '') {
			return self::fail('Не указан id заметки.');
		}

		$result = DeveloperNotes::moveToModule($id);
		if (!$result['ok']) {
			return [
				'ok' => false,
				'error' => (string)($result['error'] ?? 'Не удалось перенести заметку.'),
				'note' => null,
			];
		}

		return [
			'ok' => true,
			'error' => null,
			'note' => $result['note'],
			'notes' => DeveloperNotes::listNotes(),
		];
	}

	/**
	 * @return array{ok: false, error: string}
	 */
	private static function fail(string $error): array
	{
		return [
			'ok' => false,
			'error' => $error,
		];
	}
}
