import type { Root } from 'mdast';
import type { VFile } from 'vfile';

declare function remarkComponents(): (tree: Root, file: VFile) => void;
export default remarkComponents;
