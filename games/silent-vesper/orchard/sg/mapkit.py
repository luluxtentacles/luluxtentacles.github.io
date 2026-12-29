"""Edit SGWorld's city and 400 m chunks directly with Python 3.

Run python mapkit.py unpack EDIT_DIR. Edit EDIT_DIR/city.json or
EDIT_DIR/blocks/x_z.json, then python mapkit.py pack EDIT_DIR BUILD_DIR.
Test BUILD_DIR before installing the resulting bins in sg/world.
Unchanged records keep their original bytes. No third-party dependencies.
"""
import argparse
import gzip
import json
from pathlib import Path

WORLD = Path(__file__).resolve().parent / 'world'

def read_blocks():
    data = (WORLD / 'blocks.bin').read_bytes()
    if data[:4] != b'SGC1':
        raise ValueError('Unknown SGWorld container')
    pos = 8 + int.from_bytes(data[4:8], 'little')
    blocks = {}
    for key, size in json.loads(data[8:pos]):
        if key in blocks or len(key.split('_')) != 2:
            raise ValueError(key)
        tuple(map(int, key.split('_')))
        blocks[key] = data[pos:pos+size]
        pos += size
    if pos != len(data):
        raise ValueError('Invalid directory size')
    return blocks

def replace(path, original):
    data = path.read_bytes()
    parsed = json.loads(data)
    if parsed == json.loads(gzip.decompress(original)):
        return original
    if path.name != 'city.json' and parsed.get('k') != list(map(int,path.stem.split('_'))):
        raise ValueError(f'Wrong grid coordinates in {path}')
    return gzip.compress(data, compresslevel=9, mtime=0)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['unpack','pack'])
    parser.add_argument('edits',type=Path)
    parser.add_argument('output',type=Path,nargs='?')
    args = parser.parse_args()
    city = (WORLD/'city.bin').read_bytes()
    blocks = read_blocks()
    directory = args.edits/'blocks'
    if args.action == 'unpack':
        directory.mkdir(parents=True,exist_ok=False)
        with (args.edits/'city.json').open('xb') as f:
            f.write(gzip.decompress(city))
        for key, data in blocks.items():
            (directory/f'{key}.json').write_bytes(gzip.decompress(data))
        return
    if not args.output:
        parser.error('Supply a new output directory')
    if {p.stem for p in directory.glob('*.json')} != set(blocks):
        raise ValueError('Missing or additional blocks')
    city = replace(args.edits/'city.json',city)
    for key in blocks:
        blocks[key] = replace(directory/f'{key}.json',blocks[key])
    index = json.dumps([[k,len(v)] for k,v in blocks.items()],separators=(',',':')).encode()
    args.output.mkdir(parents=True,exist_ok=False)
    (args.output/'blocks.bin').write_bytes(b'SGC1'+len(index).to_bytes(4,'little')+index+b''.join(blocks.values()))
    (args.output/'city.bin').write_bytes(city)

if __name__ == '__main__':
    main()
