// src/components/ProductDetail/ImageCarousel.jsx

import React, { useState } from 'react';
import Lightbox from "yet-another-react-lightbox";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";

import styles from './ProductDetail.module.css';

const ImageCarousel = ({ imageUrls, productName }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [openLightbox, setOpenLightbox] = useState(false);

    const slides = imageUrls.map(url => ({
        src: url,
        alt: productName,
    }));
    
    const handleNext = () => setCurrentIndex((p) => (p + 1) % imageUrls.length);
    const handlePrev = () => setCurrentIndex((p) => (p - 1 + imageUrls.length) % imageUrls.length);

    return (
        <>
            <div className={styles.carouselContainer}>
                <img 
                    src={imageUrls[currentIndex]} 
                    alt={`${productName} - ${currentIndex + 1}`} 
                    className={styles.mainImage}
                    onClick={() => setOpenLightbox(true)}
                />
                
                {imageUrls.length > 1 && (
                    <>
                        <button onClick={handlePrev} className={`${styles.navButton} ${styles.prev}`}>‹</button>
                        <button onClick={handleNext} className={`${styles.navButton} ${styles.next}`}>›</button>
                        <div className={styles.imageCounter}>{currentIndex + 1} / {imageUrls.length}</div>
                    </>
                )}
            </div>

            <Lightbox
                open={openLightbox}
                close={() => setOpenLightbox(false)}
                slides={slides}
                index={currentIndex}
                plugins={[Zoom, Thumbnails]}
                zoom={{
                    maxZoomPixelRatio: 3,
                }}
                thumbnails={{
                    border: 0,
                    borderRadius: 4,
                }}
            />
        </>
    );
};

export default ImageCarousel;