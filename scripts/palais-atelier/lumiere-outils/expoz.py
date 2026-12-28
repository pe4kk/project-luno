# rapport de clarté photo / 3D sur les murs et partout, vue par vue (zones communes : pixels où la 3D et la photo se ressemblent)
import sys,json,numpy as np
from PIL import Image,ImageOps,ImageFilter
from exporter_grille import *
