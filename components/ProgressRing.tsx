import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { colors } from '../constants/theme';

interface ProgressRingProps {
  percentage: number;
  size: number;
  strokeWidth?: number;
  color?: string;
  showLabel?: boolean;
}

export function ProgressRing({
  percentage,
  size,
  strokeWidth = 3,
  color = colors.accent,
  showLabel = true,
}: ProgressRingProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percentage / 100);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {/* Background circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress circle */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation="-90"
          originX={size / 2}
          originY={size / 2}
        />
        {/* Label */}
        {showLabel && (
          <SvgText
            x={size / 2}
            y={size / 2 + 5}
            textAnchor="middle"
            fontSize="14"
            fontWeight="bold"
            fill={colors.ink}
          >
            {Math.round(percentage)}%
          </SvgText>
        )}
      </Svg>
    </View>
  );
}
