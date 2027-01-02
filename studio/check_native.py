"""Check the actual Studio bridge against the proof-checked Linux executable."""
import subprocess
import tempfile
import unittest

from serve import CHECK, encode_graph


class NativeGraph(unittest.TestCase):
    def test_mixer(self):
        graph = [[[0, 1], [0, 1], [2, 1], [1, 0]], [[0, 2, 0], [1, 2, 1], [2, 3, 0]]]
        with tempfile.TemporaryFile() as source:
            source.write(encode_graph(graph))
            source.seek(0)
            result = subprocess.run([str(CHECK)], stdin=source, capture_output=True, timeout=5)
        self.assertEqual((result.returncode, result.stdout.strip()), (0, b"OK"), result.stderr)


if __name__ == "__main__":
    unittest.main()
