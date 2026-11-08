import { useState } from 'react';
import { Image, Text, View } from 'react-native';

import { exerciseAssets, exerciseThumbnails } from '../catalog/assets';
import { photoUri } from '../photos';
import type { Exercise } from '../types';

export function ExerciseImage({
  exercise,
  large = false,
}: {
  exercise: Exercise;
  large?: boolean;
}) {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const localPhoto = photoUri(exercise.photoPath);
  const asset = exercise.assetKey
    ? large
      ? exerciseAssets[exercise.assetKey]
      : exerciseThumbnails[exercise.assetKey]
    : undefined;
  const imageKey = `${exercise.id}:${exercise.photoPath}:${exercise.assetKey}:${large}`;
  const source = localPhoto ? { uri: localPhoto } : asset;
  const size = large ? undefined : 52;
  return (
    <View
      className="motion-colors items-center justify-center overflow-hidden rounded-xl bg-surface-overlay"
      style={
        large
          ? { width: '100%', aspectRatio: 1.5 }
          : { width: size, height: size }
      }
    >
      {source && failedKey !== imageKey ? (
        <Image
          source={source}
          accessibilityLabel={`${exercise.name} static illustration`}
          resizeMode="contain"
          style={{ width: '100%', height: '100%' }}
          onError={() => setFailedKey(imageKey)}
        />
      ) : (
        <Text
          accessibilityLabel={`Image unavailable for ${exercise.name}`}
          className={`motion-colors text-center font-body-semibold text-muted ${large ? 'px-4 text-base' : 'text-sm'}`}
        >
          {large
            ? exercise.name
            : exercise.name
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word[0])
                .join('')}
        </Text>
      )}
    </View>
  );
}
