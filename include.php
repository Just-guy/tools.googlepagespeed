<?php

Bitrix\Main\Loader::registerAutoloadClasses(
	'tools.googlepagespeed',
	array(
		'Tools\\GooglePageSpeed\\Main'                  => 'lib/Main.php',
		'Tools\\GooglePageSpeed\\BufferGuard'           => 'lib/BufferGuard.php',
		'Tools\\GooglePageSpeed\\HtmlBuffer'            => 'lib/HtmlBuffer.php',
		'Tools\\GooglePageSpeed\\RobotDetector'         => 'lib/RobotDetector.php',
		'Tools\\GooglePageSpeed\\SettingsProvider'       => 'lib/SettingsProvider.php',
		'Tools\\GooglePageSpeed\\OptionActions'         => 'lib/OptionActions.php',
		'Tools\\GooglePageSpeed\\OptionsDefinitions'    => 'lib/OptionsDefinitions.php',
		'Tools\\GooglePageSpeed\\ScriptDeferral'        => 'lib/ScriptDeferral.php',
		'Tools\\GooglePageSpeed\\ThirdParty'            => 'lib/ThirdParty.php',
		'Tools\\GooglePageSpeed\\DeferredPresets'       => 'lib/DeferredPresets.php',
		'Tools\\GooglePageSpeed\\ScriptScanCatalog'     => 'lib/ScriptScanCatalog.php',
		'Tools\\GooglePageSpeed\\PageScriptScanner'     => 'lib/PageScriptScanner.php',
		'Tools\\GooglePageSpeed\\DeveloperNotes'        => 'lib/DeveloperNotes.php',
		'Tools\\GooglePageSpeed\\DeveloperNotesAjax'    => 'lib/DeveloperNotesAjax.php',
		'Tools\\GooglePageSpeed\\GPSOptionsTable'       => 'lib/GPSOptions.php',
		'Tools\\GooglePageSpeed\\ConnectedCssStyleTable' => 'lib/ConnectedCssStyle.php',
		'Tools\\GooglePageSpeed\\ConnectedJsScriptTable' => 'lib/ConnectedJsScript.php',
		'Tools\\GooglePageSpeed\\Psi\\Settings' => 'lib/Psi/Settings.php',
		'Tools\\GooglePageSpeed\\Psi\\ApiClient' => 'lib/Psi/ApiClient.php',
		'Tools\\GooglePageSpeed\\Psi\\VarianceStorage' => 'lib/Psi/VarianceStorage.php',
		'Tools\\GooglePageSpeed\\Psi\\VarianceAggregator' => 'lib/Psi/VarianceAggregator.php',
		'Tools\\GooglePageSpeed\\Psi\\AdminAjax' => 'lib/Psi/AdminAjax.php',
	)
);
