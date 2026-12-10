// src/components/CategoryGrid.jsx

import React from 'react';
import { Link } from 'react-router-dom';
import { categories } from '../data/categoryData';
import styles from './CategoryGrid.module.css';

function CategoryGrid() {
  const filteredCategories = categories.filter(cat => 
    cat.value !== 'cho-tang-mien-phi' && 
    cat.value !== 'tat-ca-danh-muc'
  );

  return (
    <div className={styles.categorySection}>
      <div className={styles.categoryGrid}>
        {filteredCategories.map((cat) => (
         <Link key={cat.value} to={`/tim-kiem?category=${cat.value}`} className={styles.categoryItem}>
            <img src={cat.iconUrl} alt={cat.label} className={styles.categoryIcon} />
            <span className={styles.categoryLabel}>{cat.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default CategoryGrid;