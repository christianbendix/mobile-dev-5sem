/* ___ Spacing sheet __________________________________
    This file is were We declare Spacing, so that we 
    dont have to recreate spacings throughout the app-
    lication.
   ____________________________________________________*/

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 18, xxl: 22 } as const;

/** Smallest size of anything you can tap (Android's guideline, 48 dp). */
export const TOUCH_SIZE = 48;

export const radius = { sm: 12, md: 20, lg: 22, xl: 30, pill: 999 } as const;
