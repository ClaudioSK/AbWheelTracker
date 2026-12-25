import React from 'react';
import {Alert, Animated, StyleSheet, Text} from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AchievementsScreen from '../src/screens/AchievementsScreen';
import AddExerciseScreen from '../src/screens/AddExerciseScreen';
import {getDefaultAchievements} from '../src/utils/achievements';

const {act} = ReactTestRenderer;
type Renderer = ReactTestRenderer.ReactTestRenderer;

const createNavigation = () =>
  ({navigate: jest.fn(), addListener: jest.fn(() => jest.fn())} as any);

const render = async (element: React.ReactElement): Promise<Renderer> => {
  let tree: Renderer;
  await act(async () => {
    tree = ReactTestRenderer.create(element);
  });
  return tree!;
};

const textOf = (node: ReactTestRenderer.ReactTestInstance) =>
  [node.props.children].flat().join('');

const texts = (tree: Renderer) => tree.root.findAllByType(Text).map(textOf);

const press = (tree: Renderer, label: string) =>
  act(async () => {
    let node = tree.root.findAllByType(Text).find(n => textOf(n) === label)!;
    while (!node.props.onPress) {
      node = node.parent!;
    }
    await node.props.onPress();
  });

const type = (tree: Renderer, placeholder: string, value: string) =>
  act(async () => {
    tree.root
      .findAll(
        n => n.props.placeholder === placeholder && n.props.onChangeText,
      )[0]
      .props.onChangeText(value);
  });

// El aviso es la única vista animada que se desplaza
const bannerOpacity = (tree: Renderer) =>
  tree.root
    .findAllByType(Animated.View)
    .map(node => StyleSheet.flatten(node.props.style) as any)
    .find(style => style.transform)
    .opacity.__getValue();

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  // Animaciones instantáneas
  jest
    .spyOn(Animated, 'timing')
    .mockImplementation(
      (value: any, config: any) =>
        ({start: () => value.setValue(config.toValue)} as any),
    );
  jest.spyOn(Animated, 'parallel').mockImplementation(
    animations =>
      ({
        start: (callback?: any) => {
          animations.forEach(animation => animation.start());
          callback?.({finished: true});
        },
      } as any),
  );
});
afterEach(() => jest.restoreAllMocks());

test('el formulario muestra el mismo día que se eligió', async () => {
  const tree = await render(
    <AddExerciseScreen
      navigation={createNavigation()}
      route={{params: {date: '2020-12-20'}} as any}
    />,
  );
  expect(texts(tree)).toContain('20 de diciembre de 2020');
});

test('Logros muestra el día en que se desbloqueó', async () => {
  const saved = getDefaultAchievements();
  saved[0] = {...saved[0], unlocked: true, unlockedDate: '2020-12-20'};
  await AsyncStorage.setItem('abwheelAchievements', JSON.stringify(saved));
  const tree = await render(
    <AchievementsScreen navigation={createNavigation()} />,
  );
  expect(texts(tree).join('|')).toContain('20 de diciembre de 2020');
});

test('abrir Logros primero guarda la lista completa', async () => {
  await render(<AchievementsScreen navigation={createNavigation()} />);
  const saved = JSON.parse(
    (await AsyncStorage.getItem('abwheelAchievements')) as string,
  );
  expect(saved).toEqual(getDefaultAchievements());
});

test('dos logros a la vez se muestran uno tras otro y vuelve a Home', async () => {
  const navigation = createNavigation();
  const tree = await render(
    <AddExerciseScreen
      navigation={navigation}
      route={{params: undefined} as any}
    />,
  );
  await type(tree, 'Ej: 3', '10');
  await type(tree, 'Ej: 10', '10');
  await press(tree, 'Guardar Ejercicio');
  expect(texts(tree)).toContain('Centenar de Repeticiones');
  expect(bannerOpacity(tree)).toBe(1);

  await press(tree, 'CERRAR');
  expect(texts(tree)).toContain('Primer Entrenamiento');
  expect(bannerOpacity(tree)).toBe(1);
  expect(navigation.navigate).not.toHaveBeenCalled();

  await press(tree, 'CERRAR');
  expect(navigation.navigate).toHaveBeenCalledWith('Home');
});
