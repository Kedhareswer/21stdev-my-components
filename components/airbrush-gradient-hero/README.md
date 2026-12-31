# Airbrush Gradient Hero

A race car sprayed out of the dark. A blue gradient, a lit road, and a car you only see by the dust on its edges. The number, the red lines, the wheels and the bright roofline are thousands of loose specks. Sweep through them and the car comes apart; leave it and the paint finds its way back.

- **Intro:** the car starts as a dark planet with the same light on its edge. It cracks, bursts and re-forms: the bright edge bends into the roofline, the lava in the cracks gathers into the number, the stripes and the wheels, and the dust settles into the headline and the road. Five seconds, once.
- **Input:** move across the car to blow it apart, press or tap to burst it. The faster you move, the further the dust flies; a resting pointer does nothing. Hovering or focusing the button sends a gust along the car. Left alone, a gust passes now and then.
- **Tall screens:** the headline breaks between words and the car runs further out of the frame.
- **Reduced motion:** the finished picture, standing still.
- **No WebGL2:** the same picture drawn once on a 2D canvas.

The type is [Anybody](https://fonts.google.com/specimen/Anybody), loaded from Google Fonts by the component. No dependencies or images.

## Props

| Prop | Default | |
|---|---|---|
| `title` | `After dark` | The headline |
| `line` | intro line | The supporting line |
| `ctaLabel`, `ctaHref` | `See the work`, `#work` | |
| `number` | `07` | Race number, one to three characters. An empty string leaves the door bare |
| `colors` | | `{ base, mist, glow, light, ember }`, hex. Any you leave out keep their default |
| `ink` | `#f1f2fa` | Colour of the text (hex) |
| `accent` | `#dc2a1c` | Colour of the car's paint and the button (hex) |
| `texture` | `1` | Strength of the grain and the loose dust. `0` is a clean gradient |
| `speed` | `1` | Speed of the idle drift. `0` stands still until touched |
| `height` | `100svh` | Any CSS length |
| `className` | | Added to the root |
