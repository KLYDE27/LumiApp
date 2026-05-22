declare module '*.svg' {
  import React from 'react';
  import { SvgProps } from 'react-native-svg';
  const content: React.FC<SvgProps>;
  export default content;
}

// Add this below your SVG declaration
declare module "*.png" {
  const value: any;
  export default value;
}