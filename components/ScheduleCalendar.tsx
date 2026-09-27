import React, { useState } from 'react';
import { AgentConfiguration, DayOfWeek, ScheduleOptimizationResult } from '../types';
import { Calendar as CalendarIcon, Sparkles, Clock, AlertCircle, CheckCircle, ShieldCheck, Play, ArrowRight, Zap } from 'lucide-react';
import { Button, Badge, Card, CardContent, CardHeader, CardTitle } from '../components/ui';
import { useScheduleOptimization } from '../hooks';

interface ScheduleCalendarProps {
  config: AgentConfiguration;
  onUpdateConfig: (updatedConfig: AgentConfiguration) => void;
}

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export const ScheduleCalendar: React.FC<ScheduleCalendarProps> = ({ config, onUpdateConfig }) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Sunday');
  const { result: optimizationResult, optimizing, optimize, clear } = useScheduleOptimization();

  const startHour = parseInt((config.maintenanceWindow?.startTime || '02:00').split(':')[0], 10) || 2;
  const endHour = parseInt((config.maintenanceWindow?.endTime || '05:00').split(':')[0], 10) || 5;
  const activeDays = config.maintenanceWindow?.days || [];

  const isHourInWindow = (day: DayOfWeek, hour: number) => {
    if (!activeDays.includes(day)) return false;
    if (startHour <= endHour) {
      return hour >= startHour && hour < endHour;
    }
    return hour >= startHour || hour < endHour;
  };

  const handleOptimizeWithAI = async () => {
    await optimize(config.maintenanceWindow, config.services);
  };

  const handleApplyOptimization = () => {
    if (!optimizationResult) return;
    const updated: AgentConfiguration = {
      ...config,
      maintenanceWindow: {
        ...config.maintenanceWindow,
        days: optimizationResult.recommendedDays,
        startTime: optimizationResult.recommendedStartTime,
        endTime: optimizationResult.recommendedEndTime,
      },
    };
    onUpdateConfig(updated);
    clear();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="pt-0">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2.5">
                <CalendarIcon className="text-purple-400" />
                Weekly Maintenance Window Planner & Risk Analyzer
              </CardTitle>
              <p className="text-xs text-gray-400 mt-1">
                Visual 24-hour scheduler across the week. Highlighting scheduled maintenance periods against global server traffic patterns.
              </p>
            </div>
            <Button
              variant="primary"
              icon={<Sparkles size={16} className={optimizing ? 'animate-spin' : ''} />}
              onClick={handleOptimizeWithAI}
              disabled={optimizing}
            >
              {optimizing ? 'Calculating Optimal Schedule...' : 'Optimize Schedule with Gemini'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendation Banner if Generated */}
      {optimizationResult && (
        <Card variant="outlined" className="border-purple-500/50 bg-gradient-to-r from-purple-950/80 to-blue-950/80 animate-in">
          <CardContent className="pt-0 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="text-purple-300 border-purple-500/40" icon={<Sparkles size={15} />}>
                Gemini Maintenance Window Optimization
              </Badge>
              <Badge variant="success" size="sm">
                +{optimizationResult.riskReductionScore}% Risk Reduction
              </Badge>
            </div>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h4 className="text-base font-bold text-white">
                  Recommended Slot: <span className="text-purple-300">{optimizationResult.recommendedDays.join(', ')}</span> from <span className="text-emerald-300">{optimizationResult.recommendedStartTime}</span> to <span className="text-emerald-300">{optimizationResult.recommendedEndTime}</span> UTC
                </h4>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed">{optimizationResult.rationale}</p>
                <Badge variant="outline" className="mt-2 text-emerald-400 border-emerald-500/40 font-mono text-[11px]">
                  Impact: {optimizationResult.trafficDowntimeImpact}
                </Badge>
              </div>

              <div className="flex items-center gap-3">
                <Button variant="success" size="sm" icon={<CheckCircle size={15} />} onClick={handleApplyOptimization}>
                  Apply AI Recommendation
                </Button>
                <Button variant="ghost" size="sm" onClick={clear}>Dismiss</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Interactive Weekly 7x24 Grid */}
      <Card>
        <CardContent className="pt-0">
          <div className="min-w-[760px] overflow-x-auto">
            {/* Day Columns Header */}
            <div className="grid grid-cols-8 gap-2 mb-3 text-center">
              <div className="text-xs font-mono text-gray-500 py-1 flex items-center justify-center">Time (24h)</div>
              {DAYS.map(day => {
                const isConfigured = activeDays.includes(day);
                return (
                  <div
                    key={day}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition ${
                      isConfigured
                        ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                        : 'bg-gray-900 text-gray-400 border border-gray-800'
                    }`}
                  >
                    {day.slice(0, 3)}
                    {isConfigured && <span className="block text-[10px] text-blue-400 font-normal">Active</span>}
                  </div>
                );
              })}
            </div>

            {/* Hourly Rows */}
            <div className="space-y-1">
              {HOURS.map(hour => {
                const hourStr = `${hour.toString().padStart(2, '0')}:00`;
                return (
                  <div key={hour} className="grid grid-cols-8 gap-2 items-center">
                    <div className="text-[11px] font-mono text-gray-500 text-right pr-3 select-none">{hourStr}</div>
                    {DAYS.map(day => {
                      const active = isHourInWindow(day, hour);
                      const isPeak = hour >= 10 && hour <= 17;
                      return (
                        <div
                          key={day}
                          className={`h-7 rounded-lg text-[10px] flex items-center justify-center font-mono transition-all ${
                            active
                              ? 'bg-emerald-500 text-gray-950 font-bold shadow-md shadow-emerald-500/30'
                              : isPeak
                              ? 'bg-gray-900/60 hover:bg-gray-800 text-gray-600'
                              : 'bg-gray-900/30 hover:bg-gray-800 text-gray-600'
                          }`}
                          title={`${day} ${hourStr} - ${active ? 'Maintenance Window Active' : isPeak ? 'High User Traffic' : 'Low Traffic'}`}
                        >
                          {active ? 'WINDOW' : ''}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-gray-800/80 flex flex-wrap items-center justify-between text-xs text-gray-400 gap-4">
              <div className="flex items-center gap-5">
                <Badge variant="success" dot size="sm">Active Maintenance Window</Badge>
                <Badge variant="outline" dot size="sm">Normal Operations</Badge>
              </div>
              <div className="text-gray-500 font-mono text-[11px]">
                Active: {activeDays.join(', ') || 'None'} ({config.maintenanceWindow?.startTime} - {config.maintenanceWindow?.endTime})
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};