import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SlidePlayer from '../../client/src/components/SlidePlayer.jsx';
import SlideVisual from '../../client/src/components/SlideVisual.jsx';

const visual = {
  kind: 'photo',
  label: 'Camión recolector pasando por una calle de un barrio de Costa Rica',
  layout: 'right',
  file: 'curso/semillitas-03',
};

describe('espacio para imágenes', () => {
  it('muestra qué imagen colocar, su tipo y con qué nombre guardarla', () => {
    render(<SlideVisual visual={visual} />);
    expect(screen.getByText(/\[FOTOGRAFÍA: Camión recolector pasando por una calle/)).toBeInTheDocument();
    expect(screen.getByText(/Guardar como: \/images\/curso\/semillitas-03\.jpg/)).toBeInTheDocument();
  });

  it('usa la etiqueta correcta para cada tipo de recurso visual', () => {
    const tags = { illustration: 'ILUSTRACIÓN', diagram: 'DIAGRAMA', sequence: 'SECUENCIA', icons: 'ICONOGRAFÍA' };
    for (const [kind, tag] of Object.entries(tags)) {
      const { unmount } = render(<SlideVisual visual={{ ...visual, kind, label: 'Descripción específica del recurso' }} />);
      expect(screen.getByText(new RegExp(`\\[${tag}: Descripción específica`))).toBeInTheDocument();
      unmount();
    }
  });

  describe('búsqueda del archivo de la imagen', () => {
    const stubImages = (existing) => {
      class FakeImage {
        set src(url) {
          setTimeout(() => (existing.includes(url) ? this.onload?.() : this.onerror?.()), 0);
        }
      }
      vi.stubGlobal('Image', FakeImage);
    };
    it('prueba las extensiones en orden y reemplaza el espacio por la imagen cuando existe el archivo', async () => {
      stubImages(['/images/curso/semillitas-03.png']);
      const { container } = render(<SlideVisual visual={visual} />);
      const img = await screen.findByRole('img', { name: visual.label });
      expect(img.getAttribute('src')).toBe('/images/curso/semillitas-03.png');
      expect(container.querySelector('[data-placeholder]')).toBeNull();
    });
    it('también encuentra archivos con extensión en mayúsculas', async () => {
      stubImages(['/images/curso/semillitas-03.PNG']);
      render(<SlideVisual visual={visual} />);
      expect((await screen.findByRole('img')).getAttribute('src')).toBe('/images/curso/semillitas-03.PNG');
    });
    it('usa la imagen compartida entre edades cuando no hay una propia de la edad', async () => {
      stubImages(['/images/curso/03.jpg']);
      render(<SlideVisual visual={{ ...visual, file: 'curso/03', fileAge: 'curso/semillitas-03' }} />);
      expect((await screen.findByRole('img')).getAttribute('src')).toBe('/images/curso/03.jpg');
    });
    it('prefiere la imagen propia de la edad sobre la compartida', async () => {
      stubImages(['/images/curso/03.jpg', '/images/curso/semillitas-03.png']);
      render(<SlideVisual visual={{ ...visual, file: 'curso/03', fileAge: 'curso/semillitas-03' }} />);
      expect((await screen.findByRole('img')).getAttribute('src')).toBe('/images/curso/semillitas-03.png');
    });
    it('si la imagen es opcional y no existe, no muestra ningún recuadro', async () => {
      stubImages([]);
      const { container } = render(<SlideVisual visual={{ ...visual, optional: true }} />);
      await new Promise((r) => setTimeout(r, 30));
      expect(container.querySelector('[data-placeholder]')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
    });
    it('si no existe ningún archivo, mantiene el recuadro con las instrucciones', async () => {
      stubImages([]);
      const { container } = render(<SlideVisual visual={visual} />);
      await new Promise((r) => setTimeout(r, 30));
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('[data-placeholder]')).not.toBeNull();
    });
  });
});

const slide = (n, extra = {}, type = 'content') => ({
  position: n,
  type,
  title: `Título ${n}`,
  content: { paragraphs: [`Texto ${n}.`], art: 'trash', ...extra },
});
const base = {
  activities: [],
  resources: [],
  color: '#B8C480',
  art: 'trash',
  busy: false,
  error: '',
  onPrev() {},
  onNext() {},
  onJump() {},
  isLast: false,
  completedCount: 0,
};

describe('reproductor con diseños y cantidad variable', () => {
  it('soporta cursos de más de nueve diapositivas', () => {
    const slides = Array.from({ length: 12 }, (_, i) => slide(i + 1));
    render(<SlidePlayer {...base} slides={slides} index={0} />);
    expect(screen.getByText('Diapositiva 1 de 12')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '12');
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(12);
  });

  it('coloca el espacio de imagen junto al texto o arriba según el diseño, sin ocultar el texto', () => {
    for (const layout of ['right', 'left', 'top', 'full']) {
      const { container, unmount } = render(<SlidePlayer {...base} slides={[slide(1, { visual: { ...visual, layout } })]} index={0} />);
      expect(screen.getByText('Texto 1.')).toBeInTheDocument();
      expect(container.querySelector('[data-placeholder]')).not.toBeNull();
      const sideBySide = container.querySelector('.md\\:grid-cols-5');
      expect(Boolean(sideBySide)).toBe(layout === 'right' || layout === 'left');
      unmount();
    }
  });

  it('una diapositiva sin imagen no muestra ningún espacio reservado', () => {
    const { container } = render(<SlidePlayer {...base} slides={[slide(1)]} index={0} />);
    expect(container.querySelector('[data-placeholder]')).toBeNull();
  });

  it('muestra el ejemplo cotidiano en un recuadro propio', () => {
    render(
      <SlidePlayer {...base} slides={[slide(1, { example: 'Una botella con jugo adentro se enjuaga antes de reciclar.' })]} index={0} />,
    );
    expect(screen.getByLabelText('Ejemplo')).toHaveTextContent('Ejemplo cotidiano');
    expect(screen.getByLabelText('Ejemplo')).toHaveTextContent('se enjuaga antes de reciclar');
  });
});

describe('reto en casa', () => {
  const reto = {
    id: 99,
    position: 1,
    type: 'challenge',
    question: 'Transformá un calcetín viejo en un títere',
    evaluable: false,
    options: {
      title: 'Transformá un calcetín viejo en un títere',
      time: '30 minutos',
      adult: true,
      materials: ['Un calcetín viejo y limpio.', 'Pegamento.'],
      steps: [
        { text: 'Buscá un calcetín viejo.', visual },
        { text: 'Poné tu mano adentro.' },
        { text: 'Pegá los ojos.' },
        { text: '¡Listo!' },
      ],
      reflection: '¿Cómo le diste una segunda vida a un objeto?',
    },
  };

  it('muestra materiales, pasos numerados con su espacio de imagen y la reflexión', () => {
    const { container } = render(<SlidePlayer {...base} slides={[slide(1, {}, 'activity')]} index={0} activities={[reto]} />);
    expect(screen.getByRole('heading', { name: 'Materiales' })).toBeInTheDocument();
    expect(screen.getByText('Un calcetín viejo y limpio.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Paso a paso' })).toBeInTheDocument();
    expect(screen.getAllByText(/^Paso \d:/)).toHaveLength(4);
    expect(container.querySelectorAll('[data-placeholder]')).toHaveLength(1);
    expect(screen.getByText(/Hacelo con una persona adulta/)).toBeInTheDocument();
    expect(screen.getByText('¿Cómo le diste una segunda vida a un objeto?')).toBeInTheDocument();
    expect(screen.getByText(/30 minutos/)).toBeInTheDocument();
  });

  it('al terminar pide el cierre al servidor y muestra el mensaje', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ data: { evaluable: false, feedback: '¡Qué trabajo tan bonito!' } }),
        }),
      ),
    );
    render(<SlidePlayer {...base} slides={[slide(1, {}, 'activity')]} index={0} activities={[reto]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ya lo hice o lo pensé' }));
    expect(await screen.findByText('¡Qué trabajo tan bonito!')).toBeInTheDocument();
  });
});
