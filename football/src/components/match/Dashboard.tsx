'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFootballData } from '@/contexts/FootballDataContext';
import { Loader2 } from 'lucide-react';
import { getMatchPrediction } from '@/services/footballApi';

interface DashboardProps {
  activeLeague?: string;
}

export default function Dashboard({ activeLeague = 'EPL' }: DashboardProps) {
  const { 
    getLiveMatches, 
    getUpcomingMatches,
    getRecentResults, 
    getStandings,
    isLoading,
    isStandingsLoading
  } = useFootballData();

  const [selectedMatch, setSelectedMatch] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'previous'>('upcoming');
  const [predictionData, setPredictionData] = useState<any>(null);
  const [isPredicting, setIsPredicting] = useState<boolean>(false);

  const liveMatches = getLiveMatches(activeLeague);
  const upcomingMatches = getUpcomingMatches(activeLeague);
  const recentMatches = getRecentResults(activeLeague);
  const standings = getStandings(activeLeague);
  const leagueLoading = isLoading(activeLeague);
  const standingsLoading = isStandingsLoading(activeLeague);

  const upcomingAndLive = [...liveMatches, ...upcomingMatches];

  // Set initial selected match
  useEffect(() => {
    if (!selectedMatch) {
      if (upcomingAndLive.length > 0) {
        setSelectedMatch(upcomingAndLive[0]);
      } else if (recentMatches.length > 0) {
        setSelectedMatch(recentMatches[0]);
      }
    }
  }, [upcomingAndLive, recentMatches, selectedMatch]);

  // Fetch Prediction when selectedMatch changes
  useEffect(() => {
    let isMounted = true;
    
    async function fetchPrediction() {
      if (!selectedMatch || !selectedMatch.team1 || !selectedMatch.team2) return;
      
      setIsPredicting(true);
      setPredictionData(null); // Clear previous prediction
      
      try {
        const data = await getMatchPrediction(activeLeague, selectedMatch.team1, selectedMatch.team2);
        if (isMounted) {
          setPredictionData(data);
        }
      } catch (error) {
        console.error("Failed to fetch prediction", error);
      } finally {
        if (isMounted) {
          setIsPredicting(false);
        }
      }
    }

    fetchPrediction();
    return () => {
      isMounted = false;
    };
  }, [selectedMatch, activeLeague]);

  if (leagueLoading && upcomingAndLive.length === 0 && recentMatches.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  // Group upcoming/live matches by date/time
  const groupedUpcoming: Record<string, any[]> = {};
  upcomingAndLive.forEach(match => {
    let groupKey = match.datetime_wib || match.time || 'Upcoming';
    if (!groupedUpcoming[groupKey]) {
      groupedUpcoming[groupKey] = [];
    }
    groupedUpcoming[groupKey].push(match);
  });

  // Group previous matches by date
  const groupedPrevious: Record<string, any[]> = {};
  recentMatches.forEach(match => {
    let groupKey = match.date || match.datetime_wib || 'Previous';
    if (!groupedPrevious[groupKey]) {
      groupedPrevious[groupKey] = [];
    }
    groupedPrevious[groupKey].push(match);
  });

  const renderMatchCard = (match: any, idx: number) => {
    const isSelected = selectedMatch?.matchId === match.matchId || (!selectedMatch?.matchId && selectedMatch?.team1 === match.team1);
    return (
      <motion.div 
        key={match.matchId || idx}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => setSelectedMatch(match)}
        className={`bg-[#1A1A1D] rounded-xl p-4 border transition-colors cursor-pointer ${
          isSelected ? 'border-blue-500/50 bg-[#2A2A2E]' : 'border-white/5 hover:border-white/10'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {match.homeLogo ? (
                <img src={match.homeLogo} alt={match.team1} className="w-5 h-5 object-contain" />
              ) : (
                <div className={`w-5 h-5 rounded-full ${match.color1 || 'bg-gray-600'}`}></div>
              )}
              <span className="text-sm font-medium text-white truncate max-w-[80px]">{match.team1}</span>
            </div>
            <span className="bg-[#2A2A2E] px-2 py-0.5 rounded text-sm text-gray-300 min-w-[30px] text-center">
              {match.score1 || '-'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {match.awayLogo ? (
                <img src={match.awayLogo} alt={match.team2} className="w-5 h-5 object-contain" />
              ) : (
                <div className={`w-5 h-5 rounded-full ${match.color2 || 'bg-gray-600'}`}></div>
              )}
              <span className="text-sm font-medium text-white truncate max-w-[80px]">{match.team2}</span>
            </div>
            <span className="bg-[#2A2A2E] px-2 py-0.5 rounded text-sm text-gray-300 min-w-[30px] text-center">
              {match.score2 || '-'}
            </span>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
      {/* Column 1 - Matches List with Tabs */}
      <div className="lg:col-span-3 h-[500px] lg:h-auto lg:relative">
        <div className="lg:absolute lg:inset-0 flex flex-col space-y-4 overflow-y-auto scrollbar-hide pr-2">
          <div className="flex space-x-2 bg-[#1A1A1D] p-1 rounded-xl sticky top-0 z-20 shadow-md border-b border-[#1A1A1D] shrink-0">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'upcoming' 
                  ? 'bg-[#2A2A2E] text-white shadow' 
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setActiveTab('previous')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'previous' 
                  ? 'bg-[#2A2A2E] text-white shadow' 
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Previous
            </button>
          </div>

          <div className="flex-1">
            {activeTab === 'upcoming' && (
          <div className="space-y-3">
            {upcomingAndLive.map((match, idx) => renderMatchCard(match, idx))}
            {upcomingAndLive.length === 0 && (
              <div className="text-center p-4 text-gray-500 text-sm bg-[#1A1A1D] rounded-xl">
                No upcoming matches
              </div>
            )}
          </div>
        )}

        {activeTab === 'previous' && (
          <div className="space-y-3">
            {recentMatches.map((match, idx) => renderMatchCard(match, idx))}
            {recentMatches.length === 0 && (
              <div className="text-center p-4 text-gray-500 text-sm bg-[#1A1A1D] rounded-xl">
                No previous matches
              </div>
            )}
          </div>
        )}
          </div>
        </div>
      </div>

      {/* Middle Column - Match Details & AI Prediction */}
      <div className="lg:col-span-6 xl:col-span-6 space-y-6">
        {selectedMatch ? (
          <>
            {/* Header / Score Match Card */}
            <div className="bg-[#1A1A1D] rounded-2xl p-6 border border-white/5 shadow-sm flex flex-col items-center justify-center">
              <div className="flex justify-between items-start w-full max-w-lg mx-auto">
                
                {/* Home Team */}
                <div className="flex flex-col items-center gap-2 flex-1">
                  {(predictionData?.home_logo || selectedMatch.homeLogo) ? (
                    <img src={predictionData?.home_logo || selectedMatch.homeLogo} alt={selectedMatch.team1} className="w-16 h-16 object-contain" />
                  ) : (
                    <div className={`w-16 h-16 rounded-full ${selectedMatch.color1 || 'bg-gray-600'}`}></div>
                  )}
                  <span className="text-base font-bold text-center leading-tight">{selectedMatch.team1}</span>
                  {selectedMatch.half !== 'Upcoming' && (
                    <span className="text-3xl font-black mt-1">{selectedMatch.score1 ?? '-'}</span>
                  )}
                </div>

                {/* VS / Match Info */}
                <div className="px-4 flex flex-col items-center justify-start pt-4">
                  <div className="text-gray-500 font-bold italic text-xl mb-3">vs</div>
                  <div className="inline-block bg-blue-600/20 text-blue-400 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap">
                    {selectedMatch.datetime_wib || selectedMatch.date || selectedMatch.time || "Match"}
                  </div>
                </div>

                {/* Away Team */}
                <div className="flex flex-col items-center gap-2 flex-1">
                  {(predictionData?.away_logo || selectedMatch.awayLogo) ? (
                    <img src={predictionData?.away_logo || selectedMatch.awayLogo} alt={selectedMatch.team2} className="w-16 h-16 object-contain" />
                  ) : (
                    <div className={`w-16 h-16 rounded-full ${selectedMatch.color2 || 'bg-gray-600'}`}></div>
                  )}
                  <span className="text-base font-bold text-center leading-tight">{selectedMatch.team2}</span>
                  {selectedMatch.half !== 'Upcoming' && (
                    <span className="text-3xl font-black mt-1">{selectedMatch.score2 ?? '-'}</span>
                  )}
                </div>
              </div>
            </div>
              
              {/* AI Prediction Section */}
              <div className="bg-[#151518] rounded-xl p-5 mt-4 min-h-[300px]">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <div className="text-blue-500">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
                    </div>
                    <h3 className="text-base font-bold text-blue-400">AI Prediction</h3>
                  </div>
                  {isPredicting && (
                    <div className="flex items-center gap-2 text-blue-500/80 text-xs font-semibold">
                      <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
                    </div>
                  )}
                </div>

                {!isPredicting && predictionData ? (
                  <>
                    <div className="space-y-3 mb-6">
                      {/* Win Probability Bars */}
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 w-24">
                          {predictionData.home_logo ? (
                            <img src={predictionData.home_logo} alt={selectedMatch.team1} className="w-4 h-4 object-contain" />
                          ) : selectedMatch.homeLogo ? (
                            <img src={selectedMatch.homeLogo} alt={selectedMatch.team1} className="w-4 h-4 object-contain" />
                          ) : (
                            <div className="w-4 h-4 rounded-full bg-gray-600"></div>
                          )}
                          <span className="text-gray-300 truncate">{selectedMatch.team1}</span>
                        </div>
                        <div className="flex-1 mx-3 h-2 bg-[#2A2A2E] rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${predictionData.probabilities?.home_win || 0}%` }}></div>
                        </div>
                        <span className="font-bold w-12 text-right">{predictionData.probabilities?.home_win || 0}%</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 w-24">
                          <div className="w-4 h-4 flex items-center justify-center text-[10px]">➖</div>
                          <span className="text-gray-300">Draw</span>
                        </div>
                        <div className="flex-1 mx-3 h-2 bg-[#2A2A2E] rounded-full overflow-hidden">
                          <div className="h-full bg-gray-500 rounded-full" style={{ width: `${predictionData.probabilities?.draw || 0}%` }}></div>
                        </div>
                        <span className="font-bold w-12 text-right">{predictionData.probabilities?.draw || 0}%</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 w-24">
                          {predictionData.away_logo ? (
                            <img src={predictionData.away_logo} alt={selectedMatch.team2} className="w-4 h-4 object-contain" />
                          ) : selectedMatch.awayLogo ? (
                            <img src={selectedMatch.awayLogo} alt={selectedMatch.team2} className="w-4 h-4 object-contain" />
                          ) : (
                            <div className="w-4 h-4 rounded-full bg-gray-600"></div>
                          )}
                          <span className="text-gray-300 truncate">{selectedMatch.team2}</span>
                        </div>
                        <div className="flex-1 mx-3 h-2 bg-[#2A2A2E] rounded-full overflow-hidden">
                          <div className="h-full bg-red-500 rounded-full" style={{ width: `${predictionData.probabilities?.away_win || 0}%` }}></div>
                        </div>
                        <span className="font-bold w-12 text-right">{predictionData.probabilities?.away_win || 0}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <div className="bg-[#1A1A1D] p-3 rounded-xl flex flex-col items-center justify-center text-center border border-white/5">
                        <img src={predictionData?.home_logo || selectedMatch.homeLogo} alt="Home" className="w-5 h-5 mb-2 object-contain" />
                        <div className="text-[10px] text-gray-400 mb-1">Home ELO</div>
                        <div className="font-bold text-sm">{predictionData.metrics?.home_elo || '-'}</div>
                      </div>
                      <div className="bg-[#1A1A1D] p-3 rounded-xl flex flex-col items-center justify-center text-center border border-white/5">
                        <img src={predictionData?.away_logo || selectedMatch.awayLogo} alt="Away" className="w-5 h-5 mb-2 object-contain" />
                        <div className="text-[10px] text-gray-400 mb-1">Away ELO</div>
                        <div className="font-bold text-sm">{predictionData.metrics?.away_elo || '-'}</div>
                      </div>
                      <div className="bg-[#1A1A1D] p-3 rounded-xl text-center border border-white/5">
                        <div className="text-[10px] text-gray-400 mb-1">KL Divergence</div>
                        <div className="font-bold text-sm text-yellow-500">{predictionData.metrics?.kl_divergence || '-'}</div>
                      </div>
                      <div className="bg-[#1A1A1D] p-3 rounded-xl text-center border border-white/5">
                        <div className="text-[10px] text-gray-400 mb-1">ML Blend Alpha</div>
                        <div className="font-bold text-sm text-green-500">{predictionData.metrics?.ml_blend_alpha || '-'}</div>
                      </div>
                    </div>

                    <div className="flex justify-center items-center gap-6 mb-6 bg-[#1A1A1D] p-4 rounded-xl border border-white/5">
                      <img src={predictionData?.home_logo || selectedMatch.homeLogo} alt="Home" className="w-8 h-8 object-contain" />
                      <div className="text-center">
                        <div className="text-[10px] text-gray-400 uppercase tracking-widest mb-1">Expected Score (XG)</div>
                        <div className="text-2xl font-bold">
                          {predictionData.metrics?.adjusted_home_xg || '0'} - {predictionData.metrics?.adjusted_away_xg || '0'}
                        </div>
                      </div>
                      <img src={predictionData?.away_logo || selectedMatch.awayLogo} alt="Away" className="w-8 h-8 object-contain" />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <div className="text-[10px] text-gray-400 uppercase tracking-widest">Most Likely Scores</div>
                        <div className="text-[10px] bg-blue-600/20 text-blue-400 px-2 py-0.5 rounded">
                          {predictionData.monte_carlo_simulations || 10000} SIMS
                        </div>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                        {predictionData.most_likely_scores?.slice(0, 3).map((scoreObj: any, idx: number) => (
                          <div key={idx} className={`flex-1 min-w-[70px] p-2 rounded-lg text-center text-xs font-semibold border border-white/5 flex flex-col items-center ${idx === 0 ? 'bg-[#2A2A2E]' : 'bg-[#1A1A1D]'}`}>
                            <span>{scoreObj.score}</span>
                            <span className="text-[10px] text-gray-400 font-normal mt-1">{scoreObj.probability}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : !isPredicting ? (
                  <div className="flex items-center justify-center h-[200px] text-gray-500 text-sm">
                    No prediction data available for this match.
                  </div>
                ) : null}
              </div>
          </>
        ) : (
          <div className="bg-[#1A1A1D] rounded-2xl p-12 text-center border border-white/5 flex flex-col items-center justify-center h-full min-h-[400px]">
             <p className="text-gray-400">Pilih pertandingan untuk melihat detail AI Prediction</p>
          </div>
        )}
      </div>

      {/* Right Column - Standings */}
      <div className="lg:col-span-3 xl:col-span-3 h-[500px] lg:h-auto lg:relative">
        <div className="lg:absolute lg:inset-0 bg-[#1A1A1D] rounded-2xl p-4 border border-white/5 flex flex-col overflow-y-auto scrollbar-hide">
          <h3 className="font-bold text-base mb-3 shrink-0">League Standings</h3>
          {standingsLoading && standings.length === 0 ? (
            <div className="flex justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            </div>
          ) : standings.length > 0 ? (
            <div className="space-y-1 flex-1 overflow-y-auto pr-1 scrollbar-hide">
              <div className="grid grid-cols-[20px_3fr_1fr_1fr_1fr_1fr_1.2fr_1.2fr] gap-1 text-[9px] uppercase tracking-wider text-gray-500 pb-2 border-b border-white/10">
                <div className="text-center">#</div>
                <div>Team</div>
                <div className="text-center">P</div>
                <div className="text-center">W</div>
                <div className="text-center">D</div>
                <div className="text-center">L</div>
                <div className="text-center">GD</div>
                <div className="text-center font-bold text-gray-400">Pts</div>
              </div>
              <div className="pt-1">
                {standings.map((team, idx) => (
                  <div key={team.id || team.team_id || idx} className="grid grid-cols-[20px_3fr_1fr_1fr_1fr_1fr_1.2fr_1.2fr] gap-1 items-center py-1.5 border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors rounded px-1 -mx-1">
                    <div className={`text-[10px] text-center font-bold ${
                      idx < 4 ? 'text-green-500' : 
                      idx > standings.length - 4 ? 'text-red-500' : 
                      'text-gray-500'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex items-center gap-1.5 truncate pr-1">
                      {team.logo ? (
                        <img src={team.logo} alt={team.team || team.name} className="w-3.5 h-3.5 object-contain shrink-0" />
                      ) : (
                        <div className="w-3.5 h-3.5 bg-gray-700 rounded-full shrink-0"></div>
                      )}
                      <span className="text-[11px] text-gray-200 truncate font-medium">{team.team || team.name}</span>
                    </div>
                    <div className="text-[10px] text-center text-gray-400">{team.played ?? 0}</div>
                    <div className="text-[10px] text-center text-gray-400">{team.won ?? 0}</div>
                    <div className="text-[10px] text-center text-gray-400">{team.drawn ?? 0}</div>
                    <div className="text-[10px] text-center text-gray-400">{team.lost ?? 0}</div>
                    <div className="text-[10px] text-center text-gray-400">{team.gd > 0 ? `+${team.gd}` : team.gd ?? 0}</div>
                    <div className="text-[10px] text-center font-bold text-white">{team.points ?? 0}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center p-6 text-gray-500 text-sm">
              Data klasemen tidak tersedia
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
