
export interface NodeShape {
  id: string;
  name: string;
  className: string;
}

export const NODE_SHAPES: NodeShape[] = [
  { id: 'standard', name: 'Card', className: 'rounded-xl' },
  { id: 'square', name: 'Sharp', className: 'rounded-none' },
  { id: 'pill', name: 'Pill', className: 'rounded-full' },
  { id: 'soft', name: 'Soft', className: 'rounded-[2rem]' },
  { id: 'message', name: 'Talk', className: 'rounded-2xl rounded-bl-none' },
  { id: 'window', name: 'Window', className: 'rounded-t-2xl rounded-b-none' },
  { id: 'leaf_r', name: 'Leaf R', className: 'rounded-tr-[3rem] rounded-bl-[3rem] rounded-tl-lg rounded-br-lg' },
  { id: 'leaf_l', name: 'Leaf L', className: 'rounded-tl-[3rem] rounded-br-[3rem] rounded-tr-lg rounded-bl-lg' },
  { id: 'tech', name: 'Tech', className: 'rounded-tl-2xl rounded-br-2xl rounded-tr-none rounded-bl-none' },
  { id: 'bracket', name: 'Bracket', className: 'rounded-xl border-l-4 border-r-4 border-t-0 border-b-0 rounded-none' },
];

export const DEFAULT_SHAPE = 'standard';

export const getShapeClass = (shapeId?: string) => {
  const shape = NODE_SHAPES.find(s => s.id === shapeId);
  return shape ? shape.className : NODE_SHAPES[0].className;
};
