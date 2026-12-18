import { extendTheme } from '@chakra-ui/react';
import { mode } from '@chakra-ui/theme-tools';

// Palette derived directly from the Rebuild India Foundation logo:
// Brand Navy: #0D3B66 | Midnight Navy: #071422 | Amber Gold: #E07A16 / #F59E0B | Forest Green: #136F24
const theme = extendTheme({
  config: {
    initialColorMode: 'light',
    useSystemColorMode: false
  },
  fonts: {
    heading: `'Poppins', 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`,
    body: `'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif`
  },
  fontSizes: {
    xs: '0.75rem',     // 12px
    sm: '0.875rem',    // 14px
    md: '0.9375rem',   // 15px
    lg: '1.125rem',    // 18px
    xl: '1.375rem',    // 22px
    '2xl': '1.625rem', // 26px
    '3xl': '1.875rem'  // 30px
  },
  colors: {
    navy: {
      50: '#EEF4FA',
      100: '#D4E3F3',
      200: '#A9C7E7',
      300: '#7DAADB',
      400: '#4E8AC7',
      500: '#1E5B94',
      600: '#14497A',
      700: '#0D3B66',
      800: '#092542',
      900: '#071422'
    },
    brandGold: {
      400: '#F59E0B',
      500: '#E07A16',
      600: '#C2650C'
    },
    brandGreen: {
      500: '#1E7E34',
      600: '#136F24'
    }
  },
  styles: {
    global: (props) => ({
      body: {
        bg: mode('#F7F8FA', '#071422')(props),
        color: mode('#1A202C', '#EDF2F7')(props),
        fontSize: '0.9375rem',
        lineHeight: '1.6',
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale'
      },
      'body.chakra-ui-dark': {
        '--chakra-colors-gray-800': '#F7FAFC',
        '--chakra-colors-gray-700': '#E2E8F0',
        '--chakra-colors-gray-600': '#CBD5E0',
        '--chakra-colors-gray-500': '#94A3B8',
        '--chakra-colors-gray-400': '#94A3B8',
        '--chakra-colors-gray-200': 'rgba(255, 255, 255, 0.14)',
        '--chakra-colors-gray-100': 'rgba(255, 255, 255, 0.08)',
        '--chakra-colors-gray-50': 'rgba(255, 255, 255, 0.05)',
        '--chakra-colors-navy-700': '#F59E0B',
        '--chakra-colors-navy-600': '#FBBF24',
        '--chakra-colors-navy-50': 'rgba(245, 158, 11, 0.14)',
        '--chakra-colors-blue-50': 'rgba(30, 91, 148, 0.25)',
        '--chakra-colors-green-50': 'rgba(30, 126, 52, 0.22)',
        '--chakra-colors-orange-50': 'rgba(224, 122, 22, 0.22)'
      },
      'body.chakra-ui-dark .chakra-heading': {
        color: '#F7FAFC'
      },
      'body.chakra-ui-dark .chakra-form__label': {
        color: '#E2E8F0'
      },
      'body.chakra-ui-dark input, body.chakra-ui-dark select, body.chakra-ui-dark textarea': {
        color: '#F7FAFC',
        backgroundColor: '#09192B'
      },
      'body.chakra-ui-dark option': {
        color: '#F7FAFC',
        backgroundColor: '#0D2137'
      }
    })
  },
  components: {
    Heading: {
      baseStyle: {
        fontWeight: '600',
        letterSpacing: '-0.01em',
        lineHeight: '1.35'
      },
      sizes: {
        xs: { fontSize: '0.9375rem', fontWeight: '600' },
        sm: { fontSize: '1.0625rem', fontWeight: '600' },
        md: { fontSize: '1.375rem', fontWeight: '700' },
        lg: { fontSize: '1.75rem', fontWeight: '700' }
      }
    },
    Button: {
      defaultProps: {
        colorScheme: 'navy'
      },
      variants: {
        solid: (props) =>
          props.colorScheme === 'navy'
            ? {
                bg: mode('#0D3B66', '#E07A16')(props),
                color: 'white',
                _hover: {
                  bg: mode('#14497A', '#C2650C')(props),
                  _disabled: { bg: mode('#0D3B66', '#E07A16')(props) }
                },
                _active: { bg: mode('#092542', '#A85508')(props) }
              }
            : {},
        outline: (props) =>
          props.colorScheme === 'navy'
            ? {
                borderColor: mode('#0D3B66', '#F59E0B')(props),
                color: mode('#0D3B66', '#F59E0B')(props),
                _hover: { bg: mode('#EEF4FA', 'rgba(245, 158, 11, 0.12)')(props) }
              }
            : {}
      }
    },
    Card: {
      baseStyle: (props) => ({
        container: {
          bg: mode('#FFFFFF', '#0D2137')(props),
          borderRadius: 'xl',
          borderWidth: '1px',
          borderColor: mode('#E2E8F0', 'rgba(255, 255, 255, 0.12)')(props),
          boxShadow: mode('0 1px 3px rgba(13, 59, 102, 0.06)', '0 4px 12px rgba(0, 0, 0, 0.35)')(props)
        }
      })
    },
    Modal: {
      baseStyle: (props) => ({
        dialog: {
          bg: mode('#FFFFFF', '#0D2137')(props)
        }
      })
    },
    Menu: {
      baseStyle: (props) => ({
        list: {
          bg: mode('#FFFFFF', '#0D2137')(props),
          borderColor: mode('#E2E8F0', 'rgba(255, 255, 255, 0.14)')(props)
        },
        item: {
          bg: mode('#FFFFFF', '#0D2137')(props),
          _hover: { bg: mode('#EEF4FA', 'rgba(255, 255, 255, 0.08)')(props) }
        }
      })
    },
    Popover: {
      baseStyle: (props) => ({
        content: {
          bg: mode('#FFFFFF', '#0D2137')(props),
          borderColor: mode('#E2E8F0', 'rgba(255, 255, 255, 0.14)')(props)
        }
      })
    },
    Input: {
      variants: {
        outline: (props) => ({
          field: {
            bg: mode('#FFFFFF', '#09192B')(props),
            borderColor: mode('#CBD5E0', 'rgba(255, 255, 255, 0.2)')(props),
            _hover: { borderColor: mode('#94A3B8', 'rgba(255, 255, 255, 0.35)')(props) }
          }
        })
      }
    },
    Select: {
      variants: {
        outline: (props) => ({
          field: {
            bg: mode('#FFFFFF', '#09192B')(props),
            borderColor: mode('#CBD5E0', 'rgba(255, 255, 255, 0.2)')(props)
          }
        })
      }
    },
    Textarea: {
      variants: {
        outline: (props) => ({
          bg: mode('#FFFFFF', '#09192B')(props),
          borderColor: mode('#CBD5E0', 'rgba(255, 255, 255, 0.2)')(props)
        })
      }
    },
    Table: {
      variants: {
        simple: (props) => ({
          th: {
            bg: mode('#F7F8FA', '#09192B')(props),
            color: mode('#4A5568', '#CBD5E0')(props),
            borderColor: mode('#E2E8F0', 'rgba(255, 255, 255, 0.14)')(props)
          },
          td: {
            borderColor: mode('#EDF2F7', 'rgba(255, 255, 255, 0.08)')(props)
          }
        })
      }
    }
  }
});

export default theme;
