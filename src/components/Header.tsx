import React, { useState, useEffect } from 'react';
import { View, Text } from 'react-native';

const NIGHT_GREETINGS = [
  'Good evening',
  'Welcome under the stars',
  'Embrace the quiet night',
  'Hello, creature of the dark',
  'Sweet dreams await',
  'Welcome to the midnight hour',
  'Greetings, night stargazer',
  'Rest your mind tonight',
  'Seek comfort in the shadows',
  'Under the silver glow'
];

const DAY_GREETINGS = [
  'Good morning',
  'Good afternoon',
  'Hello, sunshine',
  'Have a wonderful day',
  'Welcome to the daylight',
  'Rise and shine',
  'Embrace the warm glow',
  'Greetings, day traveler',
  'Chase the morning dew',
  'Welcome to a fresh dawn'
];

const NIGHT_NICKNAMES = [
  'Night Owl', 'Stargazer', 'Midnight Firefly', 'Dreamy Wanderer', 
  'Cosmic Traveler', 'Shadow Seeker', 'Moonlight Sleeper', 'Starry Explorer',
  'Luminous Echo', 'Midnight Nebula', 'Obsidian Voyager', 'Indigo Stardust',
  'Velvet Seeker', 'Starry Sentinel', 'Drifting Dreamer'
];

const DAY_NICKNAMES = [
  'Early Bird', 'Sun Seeker', 'Day Dreamer', 'Morning Lark', 
  'Solar Traveler', 'Vibrant Pioneer', 'Golden Breeze', 'Petal Wanderer',
  'Shining Robin', 'Bright Seedling', 'Dewy Sprout', 'Meadow Wanderer',
  'Sunflower Seeker', 'Warm Ray', 'Dawning Adventurer'
];

interface HeaderProps {
  isNight: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isNight }) => {
  const [currentTime, setCurrentTime] = useState('');
  const [greeting, setGreeting] = useState('');
  const [nickname, setNickname] = useState('');

  // Keep time updated
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      try {
        const phOptionsTime = { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', hour12: true } as const;
        const formatterTime = new Intl.DateTimeFormat('en-US', phOptionsTime);
        setCurrentTime(formatterTime.format(now));
      } catch (e) {
        setCurrentTime(now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }));
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 30000); // update every 30s
    return () => clearInterval(interval);
  }, []);

  // Update greeting and nickname based on isNight change
  useEffect(() => {
    const greetings = isNight ? NIGHT_GREETINGS : DAY_GREETINGS;
    const nicknames = isNight ? NIGHT_NICKNAMES : DAY_NICKNAMES;

    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    const randomNickname = nicknames[Math.floor(Math.random() * nicknames.length)];

    setGreeting(randomGreeting);
    setNickname(randomNickname);
  }, [isNight]);

  return (
    <View 
      className={`w-full rounded-2xl border p-4 backdrop-blur-xl shadow-lg ${
        isNight
          ? 'border-white/10 bg-[#16222f]/45 text-brand-nightText'
          : 'border-white/60 bg-white/20 text-brand-text'
      }`}
    >
      {/* Header Row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center space-x-2">
          {/* Small pulsing status dot */}
          <View 
            className={`h-2.5 w-2.5 rounded-full mr-2 ${
              isNight ? 'bg-brand-nightAccent' : 'bg-brand-gold'
            }`}
          />
          <Text 
            className={`text-xl font-extrabold tracking-tighter font-mono ${
              isNight ? 'text-brand-nightAccent' : 'text-brand-text'
            }`}
          >
            morrow
          </Text>
        </View>

        {currentTime ? (
          <View 
            className={`px-2.5 py-1 rounded-lg ${
              isNight ? 'bg-[#eae6db]/10' : 'bg-[#4a3e2e]/5'
            }`}
          >
            <Text 
              className={`text-xs font-mono ${
                isNight ? 'text-brand-nightText' : 'text-brand-text'
              }`}
            >
              {currentTime} <Text className="opacity-70 text-[9px]">PHT</Text>
            </Text>
          </View>
        ) : null}
      </View>

      {/* Greeting row */}
      {greeting && nickname ? (
        <Text 
          className={`mt-2 text-xs font-mono font-bold tracking-wide uppercase ${
            isNight ? 'text-brand-nightAccent' : 'text-brand-gold'
          }`}
        >
          {greeting}, {nickname}
        </Text>
      ) : null}

      {/* App description text */}
      <Text 
        className={`mt-1.5 text-[11px] leading-4 font-mono ${
          isNight ? 'text-gray-400' : 'text-[#7d6c56]'
        }`}
      >
        An anonymous, geolocated map of human emotion. Share how you are feeling right now and see thoughts from around the globe.
      </Text>
    </View>
  );
};
