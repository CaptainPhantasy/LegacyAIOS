'use client';

import Image from 'next/image';

export const wallpaperGradients = {
  sunset: 'from-[#FDB99B] via-[#CF8BF3] to-[#A770EF]',
  golden: 'from-[#FFD89B] via-[#FA709A] to-[#B06AB3]',
  misty: 'from-[#FFECD2] via-[#FCB69F] to-[#DDA0BB]',
  desert: 'from-[#FBD3E9] via-[#FFC2A6] to-[#FFAA85]',
} as const;

export const wallpaperImages = {
  dreamy: '/backgrounds/pexels-dreamypixel-547115.jpg',
  nature: '/backgrounds/pexels-katieburandt-1212693.jpg',
  urban: '/backgrounds/pexels-life-of-pix-7919.jpg',
  mountain: '/backgrounds/pexels-matthew-montrone-230847-1324803.jpg',
  forest: '/backgrounds/pexels-simon73-1323550.jpg',
  ocean: '/backgrounds/pexels-suissounet-2101187.jpg',
} as const;

export type WallpaperPreset = keyof typeof wallpaperGradients | keyof typeof wallpaperImages;

export const wallpaperPresets: WallpaperPreset[] = ['sunset', 'golden', 'misty', 'desert', 'dreamy', 'nature', 'urban', 'mountain', 'forest', 'ocean'];

interface WallpaperBackgroundProps {
  preset?: WallpaperPreset;
}

export function WallpaperBackground({ preset = 'dreamy' }: WallpaperBackgroundProps) {
  const isImage = preset in wallpaperImages;
  const gradient = wallpaperGradients[preset as keyof typeof wallpaperGradients] ?? wallpaperGradients.sunset;
  const imageUrl = wallpaperImages[preset as keyof typeof wallpaperImages];

  if (isImage && imageUrl) {
    return (
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={imageUrl}
          alt="Desktop wallpaper"
          fill
          className="object-cover"
          unoptimized
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
      <div className="absolute inset-0 bg-gradient-to-t from-white/25 to-transparent" />
    </div>
  );
}
