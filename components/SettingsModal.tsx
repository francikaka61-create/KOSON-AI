
import React from 'react';
import type { Settings } from '../types';
import { ToggleSwitch } from './ToggleSwitch';
import { XIcon } from './Icon';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onSettingsChange: (newSettings: Settings | ((prev: Settings) => Settings)) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange }) => {
  if (!isOpen) return null;

  const handleSettingChange = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    onSettingsChange(prev => ({ ...prev, [key]: value }));
  };
  
  const handleColorToggle = (isChecked: boolean) => {
    onSettingsChange(prev => {
      const newSettings = { ...prev, useColor: isChecked };
      if (!isChecked) {
        newSettings.useDramaticEffect = false;
      }
      return newSettings;
    });
  };

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 flex items-center justify-center animate-[fade-in_0.2s_ease-out]"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900/80 backdrop-blur-lg text-gray-200 rounded-xl border border-zinc-700/50 shadow-2xl w-full max-w-md m-4 p-6 animate-[slide-up_0.3s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Настройки</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors" aria-label="Close settings">
            <XIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <label htmlFor="useColor" className="font-semibold text-gray-100">Цветной текст в ответах</label>
              <p className="text-sm text-gray-400">Включить семантическое окрашивание текста.</p>
            </div>
            <ToggleSwitch id="useColor" checked={settings.useColor} onChange={(e) => handleColorToggle(e.target.checked)} />
          </div>

          <div className={`transition-all duration-300 ease-in-out ${settings.useColor ? 'max-h-20 opacity-100' : 'mt-0 max-h-0 opacity-0'}`}>
             {settings.useColor && (
              <div className="flex justify-between items-center pl-2 border-l-2 border-zinc-700">
                <div>
                  <label htmlFor="useDramaticEffect" className="font-semibold text-gray-100">Драматический эффект</label>
                  <p className="text-sm text-gray-400">Включает эффект кровавого дождя.</p>
                </div>
                <ToggleSwitch id="useDramaticEffect" checked={settings.useDramaticEffect} onChange={(e) => handleSettingChange('useDramaticEffect', e.target.checked)} />
              </div>
            )}
          </div>

          <div className="border-t border-zinc-800 pt-6">
            <div className="flex justify-between items-center">
                <div>
                    <label htmlFor="useVoice" className="font-semibold text-gray-100">Голосовой ответ</label>
                    <p className="text-sm text-gray-400">Озвучивать ответы KOSON.</p>
                </div>
                <ToggleSwitch id="useVoice" checked={settings.useVoice} onChange={(e) => handleSettingChange('useVoice', e.target.checked)} />
            </div>
            <div className={`transition-all duration-300 ease-in-out ${settings.useVoice ? 'max-h-24 opacity-100 pt-4' : 'max-h-0 opacity-0'}`}>
                {settings.useVoice && (
                    <div className="pl-2 border-l-2 border-zinc-700">
                        <label className="font-semibold text-gray-100 mb-2 block text-sm">Голос</label>
                        <div className="flex items-center gap-2 bg-zinc-800/50 p-1 rounded-lg">
                            <button onClick={() => handleSettingChange('voice', 'female')} className={`flex-1 text-center text-sm py-1.5 rounded-md transition-colors ${settings.voice === 'female' ? 'bg-sky-500 text-white shadow' : 'text-gray-300 hover:bg-zinc-700'}`}>Женский</button>
                            <button onClick={() => handleSettingChange('voice', 'male')} className={`flex-1 text-center text-sm py-1.5 rounded-md transition-colors ${settings.voice === 'male' ? 'bg-sky-500 text-white shadow' : 'text-gray-300 hover:bg-zinc-700'}`}>Мужской</button>
                        </div>
                    </div>
                )}
            </div>
          </div>
          <div className="border-t border-red-900/50 pt-6 bg-red-900/10 p-4 rounded-lg">
            <div className="flex justify-between items-center">
                <div>
                    <label htmlFor="isRudeMode" className="font-semibold text-red-400">Грубый режим</label>
                    <p className="text-sm text-gray-400">Осторожно: KOSON будет использовать нецензурную лексику.</p>
                </div>
                <ToggleSwitch id="isRudeMode" checked={settings.isRudeMode} onChange={(e) => handleSettingChange('isRudeMode', e.target.checked)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
